from datetime import datetime, timezone, timedelta
from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from app.models.checkout import Checkout
from app.models.event import Event
from app.models.registration import EventRegistration
from app.models.team import Team
from app.models.team_info import Team_Info
from app.models.user import User
from app.repositories.registration import RegistrationRepository
from app.repositories.team import TeamRepository
from app.repositories.team_info import TeamInfoRepository
from app.schemas.registration import EventRegistrationCreate
from app.schemas.team import TeamCreate
from app.schemas.team_info import TeamInfoCreate


IST = timezone(timedelta(hours=5, minutes=30))


def team_locked(event: Event) -> bool:
    """Team name and members can change until the day of the event (IST); from that day on they are fixed."""
    if event.start_time is None: return False
    start = event.start_time if event.start_time.tzinfo else event.start_time.replace(tzinfo=timezone.utc)
    return datetime.now(IST).date() >= start.astimezone(IST).date()


def ensure_team_editable(event: Event, user: User) -> None:
    if user.role != "admin" and team_locked(event):
        raise HTTPException(409, "Teams are locked on the day of the event. Contact the organisers for changes.")


def create_team(db: Session, user: User, event_id: int, name: str | None = None) -> Team:
    event = db.scalar(select(Event).where(Event.event_id == event_id).with_for_update())
    if event is None: raise HTTPException(404, "Event not found")
    if event.max_team_size <= 1: raise HTTPException(400, "This is an individual event")
    registration = db.scalar(select(EventRegistration).where(EventRegistration.event_id == event_id, EventRegistration.user_id == user.user_id))
    if registration is None or registration.status == "rejected": raise HTTPException(400, "Register for this event first")
    existing = db.scalar(select(Team_Info).join(Team, Team.team_id == Team_Info.team_id).where(Team_Info.user_id == user.user_id, Team.event_id == event_id))
    if existing:
        team = db.get(Team, existing.team_id)
        count = db.scalar(select(func.count()).select_from(Team_Info).where(Team_Info.team_id == team.team_id)) or 0
        if team.leader_id == user.user_id and count == 1:
            if name and name.strip(): team.team_name = name.strip()
            return team
        raise HTTPException(409, "Already belongs to a team for this event")
    if db.scalar(select(Team.team_id).where(Team.event_id == event_id, Team.leader_id == user.user_id)):
        raise HTTPException(409, "Already leads a team for this event")
    team = TeamRepository(db).create(TeamCreate(event_id=event_id, name=name), leader_id=user.user_id)
    TeamInfoRepository(db).create(TeamInfoCreate(team_id=team.team_id, user_id=user.user_id))
    return team


def join_team(db: Session, user: User, join_code: str) -> Team:
    team = db.scalar(select(Team).where(Team.join_code == join_code.upper()))
    if team is None: raise HTTPException(404, "Invalid join code")
    # Locking the event serializes joins across teams, preventing capacity races.
    event = db.scalar(select(Event).where(Event.event_id == team.event_id).with_for_update())
    if event is None: raise HTTPException(404, "Event not found")
    ensure_team_editable(event, user)
    registration = db.scalar(select(EventRegistration).where(EventRegistration.user_id == user.user_id, EventRegistration.event_id == event.event_id))
    if registration is not None and registration.status == "rejected": raise HTTPException(400, "Your registration for this event was rejected. Contact the organisers.")
    existing = db.scalar(select(Team_Info).join(Team, Team.team_id == Team_Info.team_id).where(Team_Info.user_id == user.user_id, Team.event_id == event.event_id))
    if existing:
        if existing.team_id == team.team_id: return team
        raise HTTPException(409, "Already belongs to another team for this event")
    count = db.scalar(select(func.count()).select_from(Team_Info).where(Team_Info.team_id == team.team_id)) or 0
    if count >= event.max_team_size: raise HTTPException(409, "Team is full")
    if registration is None:
        if not user.phone or not user.school_name: raise HTTPException(400, "Complete your profile before joining a team")
        # the entry fee is paid once per team, by the leader: a member joins on the leader's entry and
        # gets a registration of their own, with no payment, that follows the leader's (see sync_team_registrations)
        leader_registration = db.scalar(select(EventRegistration).where(EventRegistration.user_id == team.leader_id, EventRegistration.event_id == event.event_id))
        if leader_registration is None or leader_registration.status == "rejected":
            raise HTTPException(409, "This team's entry isn't paid yet. Ask your team leader to complete the payment first.")
        registration = RegistrationRepository(db).create(EventRegistrationCreate(event_id=event.event_id, user_id=user.user_id))
        registration.status = leader_registration.status
    TeamInfoRepository(db).create(TeamInfoCreate(team_id=team.team_id, user_id=user.user_id))
    return team


def _paid_for(db: Session, user_id, event_id: int) -> bool:
    """Has this person paid for the event themselves (an order of theirs that covers it and was submitted)?"""
    orders = db.scalars(select(Checkout).where(Checkout.user_id == user_id, Checkout.status.in_(("submitted", "verified", "rejected")))).all()
    return any(event_id in (o.event_ids or []) for o in orders)


def release_member_registration(db: Session, user_id, event_id: int) -> None:
    """A member who joined on the leader's entry (and never paid) leaves the team: their free registration goes with them."""
    if _paid_for(db, user_id, event_id): return
    registration = db.scalar(select(EventRegistration).where(EventRegistration.user_id == user_id, EventRegistration.event_id == event_id))
    if registration is not None and registration.source == "online": db.delete(registration)


def sync_team_registrations(db: Session, leader_id, event_ids: list[int], status: str) -> None:
    """The leader's payment was verified or rejected: the members who joined on it, without paying, follow it."""
    for event_id in event_ids:
        team = db.scalar(select(Team).where(Team.event_id == event_id, Team.leader_id == leader_id))
        if team is None: continue
        member_ids = [m for m in db.scalars(select(Team_Info.user_id).where(Team_Info.team_id == team.team_id)).all() if m != leader_id]
        for member_id in member_ids:
            if _paid_for(db, member_id, event_id): continue
            db.query(EventRegistration).filter(EventRegistration.user_id == member_id, EventRegistration.event_id == event_id).update(
                {EventRegistration.status: status}, synchronize_session=False)


def serialize_team(db: Session, team: Team, *, viewer: User | None = None) -> dict:
    """The team with its members. With a viewer, the join code is shown only to the leader (and admins)."""
    event = db.get(Event, team.event_id)
    rows = db.execute(select(Team_Info, User).join(User, User.user_id == Team_Info.user_id).where(Team_Info.team_id == team.team_id).order_by(Team_Info.user_id)).all()
    members = [{"id": user.user_id, "first_name": user.first_name, "last_name": user.last_name, "role": user.role} for _, user in rows]
    show_code = viewer is None or viewer.role == "admin" or viewer.user_id == team.leader_id
    return {"id": team.team_id, "name": team.team_name, "join_code": team.join_code if show_code else None, "event_id": team.event_id,
            "leader_id": team.leader_id, "min_team_size": event.min_team_size, "max_team_size": event.max_team_size,
            "members_count": len(members), "is_valid": len(members) >= event.min_team_size, "members": members}
