"""Create or update the Cognitia 2027 events from scripts/data/events.json.

The website keeps every event's details in its own events.json (frontend src/data/events.json);
the backend only needs the rows that registrations, teams and payments point to. This copies that
file into the events table, keeping the same event_id values (101 onwards), so both sides agree.

    python scripts/seed_events.py            # insert new events, update existing ones
    python scripts/seed_events.py --dry-run  # show what would change

Copy the frontend's src/data/events.json over scripts/data/events.json whenever it changes,
then run this again. Registration opens on REGISTRATION_OPENS and closes when the event starts,
matching the website.
"""
import json
import sys
from pathlib import Path

from sqlalchemy import create_engine, text

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.core.config import settings  # noqa: E402

DATA = Path(__file__).resolve().parent / "data" / "events.json"
REGISTRATION_OPENS = "2026-12-01T00:00:00+05:30"
STATUS = {"open": "published", "upcoming": "published", "closed": "published", "cancelled": "cancelled", "completed": "completed"}


def row(e: dict) -> dict:
    closed = e["status"] == "closed"
    return {
        "id": e["event_id"], "name": e["name"], "description": e.get("short_description") or e.get("description"),
        "category": e["fest"], "venue": e["venue"], "start": e["start_time"], "end": e["end_time"],
        "rs": REGISTRATION_OPENS, "re": e["start_time"] if not closed else "2026-12-01T00:00:01+05:30",
        "mn": e["min_team_size"], "mx": e["max_team_size"], "fees": e["fees"], "status": STATUS[e["status"]],
        "rulebook": e.get("rulebook_url") or e.get("brochure_url"), "poster": e.get("poster"),
    }


def main(dry_run: bool) -> None:
    events = json.loads(DATA.read_text(encoding="utf-8"))
    engine = create_engine(settings.DATABASE_URL)
    with engine.begin() as conn:
        existing = {r[0] for r in conn.execute(text("select event_id from events where event_id = any(:ids)"), {"ids": [e["event_id"] for e in events]})}
        for e in events:
            params = row(e)
            action = "update" if params["id"] in existing else "insert"
            print(f"{action:6} {params['id']}  {params['name']}")
            if dry_run:
                continue
            if action == "insert":
                conn.execute(text("""insert into events (event_id, name, description, category, venue, start_time, end_time,
                    registration_start_date, registration_end_date, min_team_size, max_team_size, fees, status, rulebook_url, poster_url)
                    values (:id, :name, :description, :category, :venue, :start, :end, :rs, :re, :mn, :mx, :fees, :status, :rulebook, :poster)"""), params)
            else:
                conn.execute(text("""update events set name=:name, description=:description, category=:category, venue=:venue,
                    start_time=:start, end_time=:end, registration_start_date=:rs, registration_end_date=:re,
                    min_team_size=:mn, max_team_size=:mx, fees=:fees, status=:status, rulebook_url=:rulebook, poster_url=:poster
                    where event_id=:id"""), params)
        if not dry_run:
            # explicit ids don't move the sequence; keep it past them so new events don't collide
            conn.execute(text("select setval(pg_get_serial_sequence('events', 'event_id'), (select max(event_id) from events))"))
    print("dry run, nothing written" if dry_run else f"done: {len(events)} events")


if __name__ == "__main__":
    main("--dry-run" in sys.argv)
