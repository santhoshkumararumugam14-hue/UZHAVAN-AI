"""
Uzhavan AI — SQLite Farmer Authentication & Recommendation History Store
- Passwords stored strictly as salted hashes via Werkzeug security helpers.
- Indian 10-digit mobile number validation.
- In-memory sliding-window rate limiting for failed login attempts.
"""

import os
import re
import time
import sqlite3
from datetime import datetime
from werkzeug.security import generate_password_hash, check_password_hash

DB_PATH = "/tmp/uzhavan.db" if os.environ.get("VERCEL") else os.path.join(os.path.dirname(__file__), "uzhavan.db")

# Sliding-window rate limit: max 5 failed logins in 300s per key
_FAILED_ATTEMPTS: dict[str, list[float]] = {}
MAX_FAILED_ATTEMPTS = 5
WINDOW_SECONDS = 300


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_db() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS farmers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                full_name TEXT NOT NULL,
                mobile TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                preferred_language TEXT NOT NULL DEFAULT 'தமிழ்',
                created_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS recommendation_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                farmer_id INTEGER NOT NULL,
                farmer_name TEXT NOT NULL,
                state TEXT NOT NULL,
                district TEXT NOT NULL,
                soil TEXT NOT NULL,
                water TEXT NOT NULL,
                season TEXT NOT NULL,
                sowing_date TEXT NOT NULL,
                budget REAL NOT NULL,
                acreage REAL NOT NULL,
                top_crop TEXT,
                created_at TEXT NOT NULL,
                FOREIGN KEY(farmer_id) REFERENCES farmers(id)
            )
            """
        )
        conn.commit()


def validate_indian_mobile(mobile: str) -> bool:
    return bool(re.fullmatch(r"[6-9]\d{9}", (mobile or "").strip()))


def validate_password_strength(password: str) -> bool:
    if not password or len(password) < 8:
        return False
    has_letter = any(c.isalpha() for c in password)
    has_digit = any(c.isdigit() for c in password)
    return has_letter and has_digit


def is_rate_limited(key: str) -> bool:
    now = time.time()
    attempts = [t for t in _FAILED_ATTEMPTS.get(key, []) if now - t < WINDOW_SECONDS]
    _FAILED_ATTEMPTS[key] = attempts
    return len(attempts) >= MAX_FAILED_ATTEMPTS


def record_failed_attempt(key: str):
    now = time.time()
    attempts = [t for t in _FAILED_ATTEMPTS.get(key, []) if now - t < WINDOW_SECONDS]
    attempts.append(now)
    _FAILED_ATTEMPTS[key] = attempts


def clear_failed_attempts(key: str):
    _FAILED_ATTEMPTS.pop(key, None)


def create_farmer(full_name: str, mobile: str, password: str, preferred_language: str) -> tuple[bool, str | int]:
    """Create a new farmer account with salted password hash. Returns (ok, id_or_error)."""
    pw_hash = generate_password_hash(password)
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M IST")
    try:
        with get_db() as conn:
            cur = conn.execute(
                """
                INSERT INTO farmers (full_name, mobile, password_hash, preferred_language, created_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (full_name.strip(), mobile.strip(), pw_hash, preferred_language.strip(), now_str),
            )
            conn.commit()
            return True, cur.lastrowid
    except sqlite3.IntegrityError:
        return False, "An account with this mobile number already exists."


def authenticate_farmer(mobile: str, password: str) -> dict | None:
    """Verify mobile + password hash. Returns farmer dict (without hash) or None."""
    with get_db() as conn:
        row = conn.execute(
            "SELECT id, full_name, mobile, password_hash, preferred_language, created_at FROM farmers WHERE mobile = ?",
            (mobile.strip(),),
        ).fetchone()
    if not row:
        return None
    if not check_password_hash(row["password_hash"], password):
        return None
    return {
        "id": row["id"],
        "full_name": row["full_name"],
        "mobile": row["mobile"],
        "preferred_language": row["preferred_language"],
        "created_at": row["created_at"],
    }


def get_farmer_by_id(farmer_id: int) -> dict | None:
    with get_db() as conn:
        row = conn.execute(
            "SELECT id, full_name, mobile, preferred_language, created_at FROM farmers WHERE id = ?",
            (farmer_id,),
        ).fetchone()
    return dict(row) if row else None


def save_farmer_history(
    farmer_id: int,
    farmer_name: str,
    state: str,
    district: str,
    soil: str,
    water: str,
    season: str,
    sowing_date: str,
    budget: float,
    acreage: float,
    top_crop: str | None,
):
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M IST")
    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO recommendation_history
            (farmer_id, farmer_name, state, district, soil, water, season, sowing_date, budget, acreage, top_crop, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (farmer_id, farmer_name, state, district, soil, water, season, sowing_date, budget, acreage, top_crop, now_str),
        )
        conn.commit()


def get_farmer_history(farmer_id: int) -> list[dict]:
    with get_db() as conn:
        rows = conn.execute(
            """
            SELECT farmer_name, state, district, soil, water, season, sowing_date, budget, acreage, top_crop, created_at
            FROM recommendation_history
            WHERE farmer_id = ?
            ORDER BY id DESC
            LIMIT 25
            """,
            (farmer_id,),
        ).fetchall()
    return [dict(r) for r in rows]
