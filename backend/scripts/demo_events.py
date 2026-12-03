"""Add or remove the demo events used to walk through registration on the Cognitia site.

    python scripts/demo_events.py add      # inserts the 10 demo events (skips if they are already there)
    python scripts/demo_events.py remove   # deletes them again, with any registrations, teams and checkouts on them

Every demo event's description ends with DEMO_MARK, which is how they are found again.
"""
import json
import sys
from pathlib import Path

from sqlalchemy import create_engine, text

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.core.config import settings  # noqa: E402

DEMO_MARK = "[Demo event for the registration walkthrough]"
SEED = Path(r"C:\Users\AGNAY\Downloads\Cognitia\scripts\mock-catalyst-seed.json")


def add(conn):
    if conn.execute(text("select count(*) from events where description like :m"), {"m": f"%{DEMO_MARK}%"}).scalar():
        print("demo events already present")
        return
    for e in json.loads(SEED.read_text(encoding="utf-8")):
        conn.execute(
            text(
                """insert into events (name, description, category, venue, start_time, end_time,
                   registration_start_date, registration_end_date, min_team_size, max_team_size, fees, status,
                   rulebook_url, poster_url, whatsapp_group_link, whatsapp_qr_url)
                   values (:name, :description, :category, :venue, :start, :end, :rs, :re, :mn, :mx, :fees,
                   'published', null, null, null, null)"""
            ),
            {
                "name": e["name"],
                "description": f"{e['description']}\n\n{DEMO_MARK}",
                "category": e["category"],
                "venue": e["venue"].replace("Â·", "·"),
                "start": e["start_time"],
                "end": e["end_time"],
                "rs": e["registration_start"],
                "re": e["registration_end"],
                "mn": e["min_team_size"],
                "mx": e["max_team_size"],
                "fees": e["fees"],
            },
        )
    print("added", conn.execute(text("select count(*) from events where description like :m"), {"m": f"%{DEMO_MARK}%"}).scalar(), "demo events")


def remove(conn):
    ids = [r[0] for r in conn.execute(text("select event_id from events where description like :m"), {"m": f"%{DEMO_MARK}%"})]
    if not ids:
        print("no demo events")
        return
    # dependants first: team members, attendance, registrations, teams
    conn.execute(text("delete from team_info where team_id in (select team_id from team where event_id = any(:ids))"), {"ids": ids})
    for table in ("event_attendance", "registration", "team"):
        conn.execute(text(f"delete from {table} where event_id = any(:ids)"), {"ids": ids})
    conn.execute(text("delete from events where event_id = any(:ids)"), {"ids": ids})
    print("removed", len(ids), "demo events")


if __name__ == "__main__":
    action = sys.argv[1] if len(sys.argv) > 1 else ""
    if action not in ("add", "remove"):
        sys.exit(__doc__)
    with create_engine(settings.DATABASE_URL).begin() as conn:
        (add if action == "add" else remove)(conn)
