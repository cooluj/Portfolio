"""Removes the fictional "Alex" film account and everything it created from a local
Eventully database, so capture.mjs can run again from a clean state.
Usage: python -I scripts/film/eventully/reset_alex.py /path/to/eventully.db"""
import sqlite3
import sys

db = sqlite3.connect(sys.argv[1])
row = db.execute("select id from user where email = 'alex@example.edu'").fetchone()
if row:
    uid = row[0]
    ev = [r[0] for r in db.execute("select id from event where created_by = ?", (uid,))]
    for e in ev:
        db.execute("delete from rsvp where event_id = ?", (e,))
    db.execute("delete from event where created_by = ?", (uid,))
    for t, col in [("rsvp", "user_id"), ("membership", "user_id"), ("saved_club", "user_id"),
                   ("user_preference", "user_id"), ("club_claim", "user_id"),
                   ("club_message", "sender_id"), ("club_role", "user_id")]:
        db.execute(f"delete from {t} where {col} = ?", (uid,))
    db.execute("update club set officer_id = null, claimed_at = null where officer_id = ?", (uid,))
    db.execute("delete from user where id = ?", (uid,))
    db.commit()
    print("removed Alex", uid, "events", ev)
else:
    print("no Alex account")
