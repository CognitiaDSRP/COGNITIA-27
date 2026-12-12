"""Everything the signed-in participant's dashboard needs, in one request.

The site used to make a call per thing (profile, registrations, team memberships, each team,
payments, stays, the stay catalogue). GET /me/overview returns all of it at once; the frontend
caches it and only asks again after the participant changes something.
"""
from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.api.deps import get_current_user
from app.api.routes.user import _private
from app.db.database import get_db
from app.models.event import Event
from app.models.facility import Facility
from app.models.facility_availed import FacilityAvailed
from app.models.registration import EventRegistration
from app.models.team import Team
from app.models.team_info import Team_Info
from app.models.transaction import Transaction
from app.models.user import User
from app.services.team import serialize_team, team_locked

router = APIRouter(prefix="/me", tags=["Me"])


@router.get("/overview")
def overview(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    rows = db.execute(select(EventRegistration, Event).join(Event, Event.event_id == EventRegistration.event_id)
                      .where(EventRegistration.user_id == user.user_id)
                      .order_by(EventRegistration.registration_id)).all()
    teams = {t.event_id: t for t in db.scalars(
        select(Team).join(Team_Info, Team_Info.team_id == Team.team_id).where(Team_Info.user_id == user.user_id)).all()}
    registrations = []
    for registration, event in rows:
        team = teams.get(event.event_id)
        registrations.append({
            "registration_id": registration.registration_id, "event_id": event.event_id, "event_name": event.name,
            "category": event.category, "registration_status": registration.status,
            "team": serialize_team(db, team, viewer=user) if team else None,
            "team_locked": team_locked(event),
        })
    transactions = db.scalars(select(Transaction).where(Transaction.user_id == user.user_id)
                              .order_by(Transaction.timestamp.desc())).all()
    stays = db.scalars(select(FacilityAvailed).where(FacilityAvailed.user_id == user.user_id)).all()
    facilities = db.scalars(select(Facility).order_by(Facility.id)).all()
    return {
        "user": _private(user),
        "registrations": registrations,
        "transactions": [{"transaction_id": t.transaction_id, "user_id": t.user_id, "amount": t.amount, "utr": t.utr,
                          "payment_image_url": t.payment_image_url, "order_id": t.order_id, "order_status": t.order_status,
                          "timestamp": t.timestamp, "reviewed_by": t.reviewed_by, "reviewed_at": t.reviewed_at,
                          "review_reason": t.review_reason, "payment_method": t.payment_method} for t in transactions],
        "stays": [{"id": s.id, "facility_id": s.facility_id, "user_id": s.user_id} for s in stays],
        "facilities": [{"id": f.id, "name": f.name, "charges": f.charges, "description": f.description,
                        "duration_days": f.duration_days} for f in facilities],
    }
