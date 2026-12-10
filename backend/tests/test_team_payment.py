"""One entry fee per team: the leader pays, members join with the code for free and follow the leader's payment."""
import os
import unittest
import uuid
from datetime import datetime, timedelta, timezone
from decimal import Decimal

os.environ.setdefault("DATABASE_URL", "sqlite:///unused-payment-test.db")

from fastapi import HTTPException
from sqlalchemy import create_engine, event as sa_event, select
from sqlalchemy.orm import sessionmaker

import app.models  # noqa: F401  (registers every table on Base.metadata)
from app.db.base import Base
from app.models.checkout import Checkout
from app.models.event import Event
from app.models.registration import EventRegistration
from app.models.team import Team
from app.models.team_info import Team_Info
from app.models.transaction import Transaction
from app.models.user import User
from app.services.team import join_team, release_member_registration
from app.services.transaction import verify_payment


class TeamPaymentTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        sa_event.listen(engine, "connect", lambda c, _: c.execute("PRAGMA foreign_keys=ON"))
        Base.metadata.create_all(engine)
        self.db = sessionmaker(bind=engine)()
        now = datetime.now(timezone.utc)
        self.event = Event(event_id=110, name="Mystery Basket", category="General", venue="LPU", fees=Decimal("349.00"),
                           min_team_size=2, max_team_size=2, status="published",
                           start_time=now + timedelta(days=60), end_time=now + timedelta(days=60, hours=3), registration_start_date=now - timedelta(days=1),
                           registration_end_date=now + timedelta(days=30))
        self.leader, self.member, self.other = (User(user_id=uuid.uuid4(), email=f"{n}@example.test", first_name=n, phone="9999999999", school_name="SCSE") for n in ("lead", "mem", "other"))
        self.db.add_all([self.event, self.leader, self.member, self.other])
        self.db.flush()

    def _leader_pays(self):
        """What submit_payment leaves behind: the order, the transaction, the leader's registration and team."""
        self.db.add(Checkout(order_id="CAT-1", user_id=self.leader.user_id, event_ids=[110], team_names={}, amount=Decimal("349.00"), status="submitted"))
        self.db.add(Transaction(user_id=self.leader.user_id, amount=Decimal("349.00"), utr="UTR1", order_id="CAT-1", order_status="awaiting_verification"))
        self.db.add(EventRegistration(event_id=110, user_id=self.leader.user_id, status="awaiting_verification"))
        team = Team(event_id=110, leader_id=self.leader.user_id, join_code="ABCDEFG")
        self.db.add(team)
        self.db.flush()
        self.db.add(Team_Info(team_id=team.team_id, user_id=self.leader.user_id))
        self.db.flush()
        return team

    def _reg(self, user):
        return self.db.scalar(select(EventRegistration).where(EventRegistration.user_id == user.user_id, EventRegistration.event_id == 110))

    def test_member_joins_free_on_the_leaders_entry(self):
        self._leader_pays()
        join_team(self.db, self.member, "ABCDEFG")
        self.assertEqual(self._reg(self.member).status, "awaiting_verification")
        self.assertIsNone(self.db.scalar(select(Checkout).where(Checkout.user_id == self.member.user_id)))

    def test_cannot_join_before_the_leader_pays(self):
        team = Team(event_id=110, leader_id=self.leader.user_id, join_code="ABCDEFG")
        self.db.add(team)
        self.db.flush()
        with self.assertRaises(HTTPException) as e:
            join_team(self.db, self.member, "ABCDEFG")
        self.assertEqual(e.exception.status_code, 409)
        self.assertIsNone(self._reg(self.member))

    def test_full_team_is_refused_without_creating_a_registration(self):
        self._leader_pays()
        join_team(self.db, self.member, "ABCDEFG")
        with self.assertRaises(HTTPException):
            join_team(self.db, self.other, "ABCDEFG")
        self.assertIsNone(self._reg(self.other))

    def test_verifying_the_leaders_payment_confirms_the_team(self):
        self._leader_pays()
        join_team(self.db, self.member, "ABCDEFG")
        verify_payment(self.db, self.db.scalar(select(Transaction)), "verified")
        self.assertEqual(self._reg(self.leader).status, "verified")
        self.assertEqual(self._reg(self.member).status, "verified")

    def test_rejecting_the_leaders_payment_rejects_the_members(self):
        self._leader_pays()
        join_team(self.db, self.member, "ABCDEFG")
        verify_payment(self.db, self.db.scalar(select(Transaction)), "rejected")
        self.assertEqual(self._reg(self.member).status, "rejected")

    def test_a_member_who_leaves_loses_the_free_registration(self):
        self._leader_pays()
        join_team(self.db, self.member, "ABCDEFG")
        release_member_registration(self.db, self.member.user_id, 110)
        self.db.flush()
        self.assertIsNone(self._reg(self.member))

    def test_a_member_who_paid_keeps_their_registration(self):
        self._leader_pays()
        self.db.add(Checkout(order_id="CAT-2", user_id=self.member.user_id, event_ids=[110], team_names={}, amount=Decimal("349.00"), status="submitted"))
        self.db.add(EventRegistration(event_id=110, user_id=self.member.user_id, status="awaiting_verification"))
        self.db.flush()
        release_member_registration(self.db, self.member.user_id, 110)
        self.assertIsNotNone(self._reg(self.member))


if __name__ == "__main__":
    unittest.main()
