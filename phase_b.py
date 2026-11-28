"""
Uzhavan AI — Phase B Features (phase_b.py)
- Feature B1: My Farm Diary + Timeline Progress (SQLite farm_diary linked to farmer phone)
- Feature B2: Disease Doctor (Gemini Vision API + 12-disease Symptom Checker fallback)
- Feature B3: Fertilizer Calculator (TNAU 2024 NPK) + Price Alert (>10% jump vs last week)
Does NOT touch or rewrite login/auth tables or routes.
"""

import os
import json
import base64
import urllib.request
import urllib.parse
from datetime import datetime, date, timedelta

from auth_db import get_db
from price_history import get_price_trend
from mandi_live import get_live_price
from district_helper import get_mandi_for_district

BASE_DIR = os.path.dirname(__file__)
DISEASES_PATH = os.path.join(BASE_DIR, "diseases.json")
CROP_DATA_PATH = os.path.join(BASE_DIR, "crop_data.json")

# TNAU 2024 recommended fertilizer dosage (kg per acre: Urea, DAP, MOP/Potash)
DEFAULT_FERTILIZER_KG = {
    "Black Gram": {"urea_kg": 15, "dap_kg": 44, "mop_kg": 17},
    "Green Gram": {"urea_kg": 15, "dap_kg": 44, "mop_kg": 17},
    "Sunflower": {"urea_kg": 45, "dap_kg": 52, "mop_kg": 40},
    "Maize Rabi": {"urea_kg": 95, "dap_kg": 54, "mop_kg": 34},
    "Maize Kharif": {"urea_kg": 95, "dap_kg": 54, "mop_kg": 34},
    "Paddy Samba": {"urea_kg": 110, "dap_kg": 44, "mop_kg": 34},
    "Paddy Kuruvai": {"urea_kg": 100, "dap_kg": 44, "mop_kg": 34},
    "Groundnut Rabi": {"urea_kg": 12, "dap_kg": 44, "mop_kg": 30},
    "Groundnut Kharif": {"urea_kg": 12, "dap_kg": 44, "mop_kg": 30},
    "Sesame": {"urea_kg": 25, "dap_kg": 20, "mop_kg": 15},
    "Bajra": {"urea_kg": 55, "dap_kg": 30, "mop_kg": 20},
    "Cotton": {"urea_kg": 65, "dap_kg": 35, "mop_kg": 27},
    "Sorghum": {"urea_kg": 60, "dap_kg": 35, "mop_kg": 25},
    "Ragi": {"urea_kg": 45, "dap_kg": 30, "mop_kg": 25},
    "Sugarcane": {"urea_kg": 220, "dap_kg": 60, "mop_kg": 75},
}

# Statutory / TNAU reference retail prices (INR per kg)
UREA_PRICE_PER_KG = 5.36
DAP_PRICE_PER_KG = 27.0
MOP_PRICE_PER_KG = 34.0


def init_phase_b_tables():
    with get_db() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS farm_diary (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                phone TEXT NOT NULL,
                crop_name TEXT NOT NULL,
                district TEXT NOT NULL,
                sow_date TEXT NOT NULL,
                harvest_date TEXT NOT NULL,
                day_num INTEGER NOT NULL,
                task_date TEXT NOT NULL,
                title TEXT NOT NULL,
                done INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS price_alerts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                phone TEXT NOT NULL,
                crop_name TEXT NOT NULL,
                mandi TEXT NOT NULL,
                old_price REAL NOT NULL,
                new_price REAL NOT NULL,
                pct_change REAL NOT NULL,
                message TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.commit()


def _parse_dmy_or_iso(dt_str: str) -> date:
    s = (dt_str or "").strip()
    for fmt in ("%d/%m/%Y", "%Y-%m-%d"):
        try:
            return datetime.strptime(s, fmt).date()
        except ValueError:
            continue
    return date.today()


def get_logged_in_farm_profile(farmer: dict | None) -> dict:
    """Read saved farm details from existing recommendation_history for the logged-in farmer."""
    if not farmer:
        return {"logged_in": False, "farm_profile_available": False, "phone": "guest", "district": "Chengalpattu", "soil": "Clay", "land_acre": 2.5, "crop": "Black Gram"}
    with get_db() as conn:
        row = conn.execute(
            """
            SELECT state, district, soil, water, budget, acreage, top_crop
            FROM recommendation_history
            WHERE farmer_id = ?
            ORDER BY id DESC LIMIT 1
            """,
            (farmer["id"],),
        ).fetchone()
    if row:
        return {
            "logged_in": True,
            "farm_profile_available": True,
            "phone": farmer["mobile"],
            "farmer_name": farmer["full_name"],
            "preferred_language": farmer.get("preferred_language", "தமிழ்"),
            "state": row["state"] or "Tamil Nadu",
            "district": row["district"] or "",
            "soil": row["soil"] or "",
            "water": row["water"] or "Medium",
            "budget": float(row["budget"] or 25000),
            "land_acre": float(row["acreage"] or 2.5),
            "crop": row["top_crop"] or "Black Gram",
        }
    return {
        "logged_in": True,
        "farm_profile_available": False,
        "phone": farmer["mobile"],
        "farmer_name": farmer["full_name"],
        "preferred_language": farmer.get("preferred_language", "தமிழ்"),
        "state": "",
        "district": "",
        "soil": "",
        "water": "",
        "budget": None,
        "land_acre": None,
        "crop": "Black Gram",
    }


def auto_create_diary(
    phone: str,
    crop_name: str,
    district: str,
    sow_date_str: str,
    harvest_date_str: str,
    duration_days: int,
    expected_profit: float,
) -> list[dict]:
    """Auto-create 5-step crop diary from Sow Date to Harvest Date if not already created for this crop/sow_date."""
    init_phase_b_tables()
    sow_dt = _parse_dmy_or_iso(sow_date_str)
    dur = max(int(duration_days or 75), 30)
    harv_dt = sow_dt + timedelta(days=dur)

    with get_db() as conn:
        existing = conn.execute(
            """
            SELECT id FROM farm_diary
            WHERE phone = ? AND crop_name = ? AND sow_date = ?
            LIMIT 1
            """,
            (phone, crop_name, sow_dt.strftime("%d/%m/%Y")),
        ).fetchone()
        if existing:
            return get_diary(phone)["tasks"]

        d1 = 1
        d2 = max(10, round(dur * 0.2))
        d3 = max(d2 + 10, round(dur * 0.4))
        d4 = max(d3 + 10, dur - 10)
        d5 = dur
        milestones = [
            (d1, "Sow Seeds"),
            (d2, "First Water + Urea 10kg"),
            (d3, "Spray Neem Oil"),
            (d4, "Check Price - Good time to sell?"),
            (d5, f"Harvest - Expected Profit ₹{int(round(expected_profit)):,}"),
        ]
        now_str = datetime.now().strftime("%Y-%m-%d %H:%M IST")
        for day_num, title in milestones:
            t_dt = (sow_dt + timedelta(days=day_num - 1)).strftime("%d/%m/%Y")
            conn.execute(
                """
                INSERT INTO farm_diary
                (phone, crop_name, district, sow_date, harvest_date, day_num, task_date, title, done, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
                """,
                (phone, crop_name, district, sow_dt.strftime("%d/%m/%Y"), harv_dt.strftime("%d/%m/%Y"), day_num, t_dt, title, now_str),
            )
        conn.commit()
    return get_diary(phone)["tasks"]


def get_diary(phone: str) -> dict:
    init_phase_b_tables()
    with get_db() as conn:
        rows = conn.execute(
            """
            SELECT id, crop_name, district, sow_date, harvest_date, day_num, task_date, title, done
            FROM farm_diary
            WHERE phone = ?
            ORDER BY id ASC
            """,
            (phone,),
        ).fetchall()
    tasks = [dict(r) for r in rows]
    total = len(tasks)
    done_count = sum(1 for t in tasks if t["done"])
    pct = round((done_count / total) * 100) if total else 0
    return {
        "tasks": tasks,
        "total": total,
        "done_count": done_count,
        "progress_pct": pct,
    }


def toggle_diary_task(task_id: int, done: bool, phone: str) -> dict:
    init_phase_b_tables()
    with get_db() as conn:
        conn.execute(
            "UPDATE farm_diary SET done = ? WHERE id = ? AND phone = ?",
            (1 if done else 0, int(task_id), phone),
        )
        conn.commit()
    return get_diary(phone)


def add_diary_task(phone: str, crop_name: str, district: str, title: str, day_num: int = 30) -> dict:
    init_phase_b_tables()
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M IST")
    today_dmy = date.today().strftime("%d/%m/%Y")
    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO farm_diary
            (phone, crop_name, district, sow_date, harvest_date, day_num, task_date, title, done, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
            """,
            (phone, crop_name or "Crop", district or "Tamil Nadu", today_dmy, today_dmy, day_num, today_dmy, title, now_str),
        )
        conn.commit()
    return get_diary(phone)


def _load_diseases() -> list[dict]:
    with open(DISEASES_PATH, encoding="utf-8") as f:
        return (json.load(f) or {}).get("diseases", [])


def _load_gemini_key() -> str:
    val = os.environ.get("GEMINI_API_KEY", "").strip()
    if val and val != "PASTE_YOUR_KEY_HERE":
        return val
    env_path = os.path.join(BASE_DIR, ".env")
    if os.path.exists(env_path):
        try:
            with open(env_path, encoding="utf-8") as f:
                for line in f:
                    line = line.strip()
                    if not line or line.startswith("#") or "=" not in line:
                        continue
                    k, v = line.split("=", 1)
                    if k.strip() == "GEMINI_API_KEY":
                        cleaned = v.strip().strip('"').strip("'")
                        if cleaned and cleaned != "PASTE_YOUR_KEY_HERE":
                            return cleaned
        except Exception:
            pass
    return ""


def analyze_leaf_photo(image_bytes: bytes, mime_type: str, district: str) -> dict:
    """
    Analyze leaf photo via Gemini Vision API.
    If API key is missing or call fails, returns available=False with Symptom Checker prompt.
    """
    api_key = _load_gemini_key()
    shop = f"{district} TANFED / PACS Agro Service Centre"
    if not api_key:
        return {
            "available": False,
            "error": "Live Data Not Available - Try Symptom Checker",
            "shop": shop,
        }

    b64 = base64.b64encode(image_bytes).decode("ascii")
    prompt = (
        "Identify the crop disease from this leaf photo. Respond in valid JSON only with keys: "
        "disease_name, tamil_name, confidence_pct (number 0-100), solution_tamil, dosage, cost_inr (number), prevention, crop."
    )
    payload = {
        "contents": [{
            "parts": [
                {"text": prompt},
                {"inline_data": {"mime_type": mime_type or "image/jpeg", "data": b64}},
            ]
        }]
    }
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={urllib.parse.quote(api_key)}"
    try:
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
        )
        with urllib.request.urlopen(req, timeout=15) as resp:
            raw = json.loads(resp.read().decode("utf-8"))
        text = raw["candidates"][0]["content"]["parts"][0]["text"].strip()
        text = text.replace("```json", "").replace("```", "").strip()
        parsed = json.loads(text)
        return {
            "available": True,
            "source": "Gemini Vision AI",
            "crop": parsed.get("crop", "Crop"),
            "disease_name": parsed.get("disease_name", "Leaf Disease"),
            "tamil_name": parsed.get("tamil_name", ""),
            "confidence_pct": parsed.get("confidence_pct", 85),
            "solution_tamil": parsed.get("solution_tamil", ""),
            "dosage": parsed.get("dosage", ""),
            "cost_inr": parsed.get("cost_inr", 400),
            "shop": shop,
            "prevention": parsed.get("prevention", ""),
            "spray_task": f"Spray {parsed.get('dosage', 'recommended treatment')} for {parsed.get('disease_name', 'Leaf Disease')}",
        }
    except Exception:
        return {
            "available": False,
            "error": "Live Data Not Available - Try Symptom Checker",
            "shop": shop,
        }


def symptom_checker(yellow_leaf: bool, spots: bool, crop_hint: str, district: str) -> dict:
    """2-question Symptom Checker backed by verified diseases.json (12 TNAU diseases)."""
    diseases = _load_diseases()
    shop = f"{district} TANFED / PACS Agro Service Centre"
    matches = [
        d for d in diseases
        if bool(d.get("yellow_leaf")) == bool(yellow_leaf) and bool(d.get("spots")) == bool(spots)
    ]
    if crop_hint:
        c_low = crop_hint.strip().lower()
        crop_matches = [d for d in matches if d["crop"].lower() in c_low or c_low in d["crop"].lower()]
        if crop_matches:
            matches = crop_matches
    if not matches:
        matches = [d for d in diseases if bool(d.get("yellow_leaf")) == bool(yellow_leaf)] or diseases[:1]
    best = dict(matches[0])
    best["available"] = True
    best["source"] = "TNAU Symptom Checker (diseases.json)"
    best["confidence_pct"] = 82
    best["shop"] = shop
    best["alternatives"] = [m["disease_name"] for m in matches[1:4]]
    return best


def calculate_fertilizer(crop_name: str, acres: float, district: str) -> dict:
    """Calculate TNAU 2024 Urea, DAP, and Potash (MOP) quantities & costs."""
    acres_val = max(float(acres or 1.0), 0.1)
    rates = DEFAULT_FERTILIZER_KG.get(crop_name)
    if not rates:
        for k, v in DEFAULT_FERTILIZER_KG.items():
            if k.lower() in (crop_name or "").lower() or (crop_name or "").lower() in k.lower():
                rates = v
                break
    if not rates:
        rates = {"urea_kg": 45, "dap_kg": 35, "mop_kg": 25}

    urea_kg = round(rates["urea_kg"] * acres_val, 1)
    dap_kg = round(rates["dap_kg"] * acres_val, 1)
    mop_kg = round(rates["mop_kg"] * acres_val, 1)

    urea_cost = round(urea_kg * UREA_PRICE_PER_KG)
    dap_cost = round(dap_kg * DAP_PRICE_PER_KG)
    mop_cost = round(mop_kg * MOP_PRICE_PER_KG)
    total_cost = urea_cost + dap_cost + mop_cost

    return {
        "crop": crop_name,
        "acres": acres_val,
        "district": district,
        "source": "TNAU 2024",
        "urea_kg": urea_kg,
        "dap_kg": dap_kg,
        "mop_kg": mop_kg,
        "urea_cost": urea_cost,
        "dap_cost": dap_cost,
        "mop_cost": mop_cost,
        "total_cost": total_cost,
        "shop": f"{district} TANFED / PACS Agro Service Centre",
    }


def check_and_save_price_alert(
    phone: str,
    crop_name: str,
    district: str,
    override_price: float | None = None,
) -> dict:
    """
    Compare current price (or manual test override) against 7-day-ago price in mandi_prices_history.json.
    If jump > 10%, save to price_alerts table and return alert payload.
    """
    init_phase_b_tables()
    mandi = get_mandi_for_district(district) or district
    trend = get_price_trend(crop_name, mandi, days=30)
    history = trend.get("history") or []
    if len(history) < 7:
        return {"alert": False, "reason": "Insufficient 7-day price history"}

    last_week_price = float(history[-7]["price"])
    if override_price is not None:
        current_price = float(override_price)
    else:
        live_info = get_live_price(crop_name, mandi)
        current_price = float(live_info.get("price_used") or history[-1]["price"])

    pct_change = round(((current_price - last_week_price) / last_week_price) * 100, 1) if last_week_price > 0 else 0.0
    if pct_change > 10.0:
        msg = f"{crop_name} in {mandi} ₹{last_week_price:g} -> ₹{current_price:g} (+{pct_change}%). Good time to sell!"
        now_str = datetime.now().strftime("%Y-%m-%d %H:%M IST")
        with get_db() as conn:
            conn.execute(
                """
                INSERT INTO price_alerts (phone, crop_name, mandi, old_price, new_price, pct_change, message, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (phone, crop_name, mandi, last_week_price, current_price, pct_change, msg, now_str),
            )
            conn.commit()
        return {
            "alert": True,
            "crop": crop_name,
            "mandi": mandi,
            "old_price": last_week_price,
            "new_price": current_price,
            "pct_change": pct_change,
            "message": msg,
        }
    return {"alert": False, "pct_change": pct_change, "old_price": last_week_price, "new_price": current_price}


def get_recent_price_alerts(phone: str) -> list[dict]:
    init_phase_b_tables()
    with get_db() as conn:
        rows = conn.execute(
            """
            SELECT crop_name, mandi, old_price, new_price, pct_change, message, created_at
            FROM price_alerts
            WHERE phone = ?
            ORDER BY id DESC
            LIMIT 5
            """,
            (phone,),
        ).fetchall()
    return [dict(r) for r in rows]
