"""
Uzhavan AI — Historical Mandi Price Trend & 7-Day Moving Average Forecast (price_history.py)
Stores and appends records in mandi_prices_history.json without overwriting existing dates.
If history has fewer than 7 days, disables forecast line and returns clear message.
"""

import os
import json
from datetime import datetime, date, timedelta

BASE_DIR = os.path.dirname(__file__)
HISTORY_PATH = os.path.join(BASE_DIR, "mandi_prices_history.json")


def _load_history() -> list[dict]:
    if not os.path.exists(HISTORY_PATH):
        return []
    try:
        with open(HISTORY_PATH, encoding="utf-8") as f:
            data = json.load(f)
            return data if isinstance(data, list) else []
    except Exception:
        return []


def _save_history(records: list[dict]) -> None:
    target = "/tmp/mandi_prices_history.json" if os.environ.get("VERCEL") else HISTORY_PATH
    try:
        with open(target, "w", encoding="utf-8") as f:
            json.dump(records, f, indent=2, ensure_ascii=False)
    except Exception:
        pass


def append_price(crop: str, mandi: str, date_str: str, price: float) -> bool:
    """
    Append a new price observation to mandi_prices_history.json.
    Never overwrites an existing (crop, mandi, date) record.
    Returns True if a new record was appended.
    """
    if not crop or not mandi or not date_str or price is None:
        return False
    records = _load_history()
    c_norm = crop.strip().lower()
    m_norm = mandi.strip().lower()
    d_norm = date_str.strip()[:10]
    for r in records:
        if (
            str(r.get("crop", "")).strip().lower() == c_norm
            and str(r.get("mandi", "")).strip().lower() == m_norm
            and str(r.get("date", "")).strip()[:10] == d_norm
        ):
            return False
    records.append({
        "crop": crop.strip(),
        "mandi": mandi.strip(),
        "date": d_norm,
        "price": round(float(price), 2),
    })
    _save_history(records)
    return True


def _normalize_crop_key(crop: str) -> str:
    c = (crop or "").strip().lower()
    if "paddy" in c:
        return "paddy"
    if "maize" in c:
        return "maize"
    if "groundnut" in c:
        return "groundnut"
    return c


def get_price_trend(crop: str, mandi: str, days: int = 30) -> dict:
    """
    Return last 30 days actual prices + 7-day Moving Average forecast.
    If fewer than 7 days of history exist, forecast_available=False.
    """
    records = _load_history()
    c_key = _normalize_crop_key(crop)
    m_key = (mandi or "").strip().lower()

    matched = [
        r for r in records
        if _normalize_crop_key(r.get("crop", "")) == c_key
        and str(r.get("mandi", "")).strip().lower() == m_key
    ]
    matched.sort(key=lambda r: r.get("date", ""))
    matched = matched[-days:]

    history = []
    for r in matched:
        try:
            dt_obj = datetime.strptime(r["date"][:10], "%Y-%m-%d")
            history.append({
                "date": r["date"][:10],
                "date_label": dt_obj.strftime("%d %b"),
                "price": round(float(r["price"]), 2),
            })
        except Exception:
            continue

    if not history:
        return {
            "available": False,
            "crop": crop,
            "mandi": mandi,
            "history": [],
            "forecast": [],
            "forecast_available": False,
            "forecast_note": "Not enough data for forecast - Need 7 days history",
            "warning_label": "Forecast - Not Guaranteed - Based on Past Trend Only",
            "summary": None,
        }

    prices = [h["price"] for h in history]
    low_p = round(min(prices), 2)
    high_p = round(max(prices), 2)
    first_p = prices[0]
    last_p = prices[-1]
    diff = round(last_p - first_p, 2)
    pct = round((diff / first_p) * 100, 1) if first_p > 0 else 0.0
    sign = "+" if diff >= 0 else ""

    forecast = []
    forecast_available = len(history) >= 7
    forecast_note = ""
    if forecast_available:
        window = list(prices[-7:])
        last_dt = datetime.strptime(history[-1]["date"], "%Y-%m-%d").date()
        for step in range(1, 8):
            avg = round(sum(window[-7:]) / 7.0, 2)
            f_dt = last_dt + timedelta(days=step)
            forecast.append({
                "date": f_dt.isoformat(),
                "date_label": f_dt.strftime("%d %b"),
                "price": avg,
            })
            window.append(avg)
    else:
        forecast_note = "Not enough data for forecast - Need 7 days history"

    return {
        "available": True,
        "crop": crop,
        "mandi": mandi,
        "history": history,
        "forecast": forecast,
        "forecast_available": forecast_available,
        "forecast_note": forecast_note,
        "warning_label": "Forecast - Not Guaranteed - Based on Past Trend Only",
        "summary": {
            "low": low_p,
            "high": high_p,
            "latest": last_p,
            "change": diff,
            "change_pct": pct,
            "text": f"Last {len(history)} Days: Low ₹{low_p:g}, High ₹{high_p:g}, Change: {sign}₹{diff:g} ({sign}{pct}%)",
        },
    }


def list_tracked_options() -> dict:
    records = _load_history()
    crops = sorted({r["crop"] for r in records if r.get("crop")})
    mandis = sorted({r["mandi"] for r in records if r.get("mandi")})
    return {"crops": crops, "mandis": mandis}
