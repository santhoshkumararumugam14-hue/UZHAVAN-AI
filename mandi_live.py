"""
Uzhavan AI — Live eNAM / Agmarknet Mandi Price Integration (mandi_live.py)
3-Level Fallback:
  Level 1 (live): Today's real Agmarknet price from data.gov.in
  Level 2 (cached): Saved price in mandi_prices.json (<= 7 days old)
  Level 3 (msp): CACP 2024-25 MSP from msp_prices.json
Never returns blank, 0, or null price.
"""

import os
import json
import logging
import urllib.request
import urllib.parse
from datetime import datetime, date, timedelta

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

BASE_DIR = os.path.dirname(__file__)
MANDI_CACHE_FILE = os.path.join(BASE_DIR, "mandi_prices.json")
MSP_FILE = os.path.join(BASE_DIR, "msp_prices.json")
AGMARKNET_URL = "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070"
HTTP_TIMEOUT = 10
logger = logging.getLogger("uzhavan")

TARGET_CROPS = [
    "Paddy", "Black Gram", "Green Gram", "Groundnut", "Maize",
    "Sunflower", "Sesame", "Sugarcane", "Cotton", "Banana"
]

CROP_API_MAP = {
    "Paddy": ["Paddy(Dhan)(Common)", "Paddy(Dhan)", "Paddy"],
    "Black Gram": ["Urad", "Black Gram (Urd Beans)(Whole)", "Black Gram"],
    "Green Gram": ["Moong", "Green Gram (Moong)(Whole)", "Green Gram"],
    "Groundnut": ["Groundnut", "Groundnut (Split)"],
    "Maize": ["Maize"],
    "Sunflower": ["Sunflower", "Sunflower Seed"],
    "Sesame": ["Sesamum(Sesame,Gingelly,Til)", "Sesame", "Sesamum"],
    "Sugarcane": ["Sugarcane"],
    "Cotton": ["Cotton"],
    "Banana": ["Banana", "Banana - Green"],
}

TARGET_MANDIS = [
    "Chengalpattu", "Kanchipuram", "Vellore", "Ariyalur", "Thanjavur",
    "Tiruppur", "Erode", "Madurai", "Salem", "Coimbatore"
]


def _normalize_crop(crop_name: str) -> str:
    c_low = (crop_name or "").strip().lower()
    for tc in TARGET_CROPS:
        if c_low == tc.lower() or c_low.startswith(tc.lower()):
            return tc
    return crop_name.strip()


def _normalize_mandi(mandi_name: str) -> str:
    m_low = (mandi_name or "").strip().lower()
    for tm in TARGET_MANDIS:
        if tm.lower() in m_low or m_low in tm.lower():
            return tm
    return (mandi_name or "Chengalpattu").strip()


def _load_msp() -> dict:
    if not os.path.exists(MSP_FILE):
        return {}
    with open(MSP_FILE, encoding="utf-8") as f:
        return json.load(f)


def _load_cache() -> dict:
    if not os.path.exists(MANDI_CACHE_FILE):
        return {"last_refreshed": None, "prices": {}, "history": {}}
    try:
        with open(MANDI_CACHE_FILE, encoding="utf-8") as f:
            data = json.load(f)
        if isinstance(data, list):
            # Support list format if present
            prices = {}
            for item in data:
                k = f"{item.get('crop')}|{item.get('mandi')}"
                prices[k] = item
            return {"last_refreshed": None, "prices": prices, "history": {}}
        data.setdefault("prices", {})
        data.setdefault("history", {})
        return data
    except Exception:
        return {"last_refreshed": None, "prices": {}, "history": {}}


def _save_cache(cache_data: dict):
    with open(MANDI_CACHE_FILE, "w", encoding="utf-8") as f:
        json.dump(cache_data, f, indent=2, ensure_ascii=False)


def _get_api_key() -> str:
    return (os.getenv("ENAM_API_KEY") or os.getenv("DATA_GOV_API_KEY") or "").strip()


def _is_cache_stale(cache_data: dict, hours: int = 6) -> bool:
    lr = cache_data.get("last_refreshed")
    if not lr:
        return True
    try:
        dt = datetime.fromisoformat(lr)
        return (datetime.now() - dt) > timedelta(hours=hours)
    except Exception:
        return True


def _calc_trend(cache_data: dict, key: str, current_price: float) -> str:
    hist = cache_data.get("history", {}).get(key, [])
    if len(hist) < 2:
        return "No trend yet"
    # Compare against oldest entry in 7-day history
    prev_price = float(hist[0].get("price", current_price))
    diff = round(current_price - prev_price, 1)
    if diff > 0:
        return f"↑ ₹{diff} from last week"
    if diff < 0:
        return f"↓ ₹{abs(diff)} from last week"
    return "No change from last week"


def refresh_prices() -> dict:
    """
    Fetch real Agmarknet prices from data.gov.in for Tamil Nadu across the 10 target mandis & 10 crops.
    Updates mandi_prices.json safely. Never crashes if key is missing or API fails.
    """
    api_key = _get_api_key()
    cache_data = _load_cache()
    today_iso = date.today().isoformat()

    if not api_key or api_key == "PASTE_YOUR_KEY_HERE":
        logger.warning("ENAM_API_KEY not configured in .env; skipping live mandi refresh.")
        return {"ok": False, "updated": 0, "reason": "API key not configured"}

    try:
        params = urllib.parse.urlencode({
            "api-key": api_key,
            "format": "json",
            "limit": "1000",
            "filters[state]": "Tamil Nadu",
        })
        url = f"{AGMARKNET_URL}?{params}"
        req = urllib.request.Request(url, headers={"User-Agent": "UzhavanAI/2.0"})
        with urllib.request.urlopen(req, timeout=HTTP_TIMEOUT) as resp:
            if resp.status != 200:
                return {"ok": False, "updated": 0, "reason": f"HTTP {resp.status}"}
            payload = json.loads(resp.read().decode("utf-8"))

        records = payload.get("records") or []
        updated_count = 0

        for rec in records:
            market_raw = (rec.get("market") or "").strip()
            comm_raw = (rec.get("commodity") or "").strip()
            modal_raw = rec.get("modal_price")
            if not market_raw or not comm_raw or modal_raw is None:
                continue

            matched_mandi = next((m for m in TARGET_MANDIS if m.lower() in market_raw.lower()), None)
            if not matched_mandi:
                continue

            matched_crop = None
            for tc, aliases in CROP_API_MAP.items():
                if any(a.lower() == comm_raw.lower() or a.lower() in comm_raw.lower() for a in aliases):
                    matched_crop = tc
                    break
            if not matched_crop:
                continue

            try:
                price_kg = round(float(modal_raw) / 100.0, 2)
                if price_kg <= 0:
                    continue
            except (ValueError, TypeError):
                continue

            key = f"{matched_crop}|{matched_mandi}"
            entry = {
                "crop": matched_crop,
                "mandi": matched_mandi,
                "price": price_kg,
                "date": today_iso,
                "source": "live",
            }
            cache_data["prices"][key] = entry

            # Update 7-day history
            hist_list = cache_data["history"].get(key, [])
            hist_list = [h for h in hist_list if (date.today() - date.fromisoformat(h["date"])).days <= 7]
            if not hist_list or hist_list[-1]["date"] != today_iso:
                hist_list.append({"date": today_iso, "price": price_kg})
            else:
                hist_list[-1]["price"] = price_kg
            cache_data["history"][key] = hist_list
            updated_count += 1

        cache_data["last_refreshed"] = datetime.now().isoformat(timespec="seconds")
        _save_cache(cache_data)
        return {"ok": True, "updated": updated_count, "last_refreshed": cache_data["last_refreshed"]}
    except Exception as exc:
        logger.warning("Agmarknet refresh failed: %s", type(exc).__name__)
        return {"ok": False, "updated": 0, "reason": type(exc).__name__}


def get_live_price(crop: str, mandi: str) -> dict:
    """
    3-Level Fallback for (crop, mandi):
      1. Live today from Agmarknet / fresh cache dated today with source='live'
      2. Cached price <= 7 days old from mandi_prices.json
      3. MSP from msp_prices.json
    """
    norm_crop = _normalize_crop(crop)
    norm_mandi = _normalize_mandi(mandi)
    key = f"{norm_crop}|{norm_mandi}"
    today_dt = date.today()
    today_iso = today_dt.isoformat()

    cache_data = _load_cache()
    if _is_cache_stale(cache_data, hours=6):
        refresh_prices()
        cache_data = _load_cache()

    cached_entry = cache_data.get("prices", {}).get(key)
    if cached_entry:
        try:
            c_dt = date.fromisoformat(cached_entry["date"][:10])
            age_days = (today_dt - c_dt).days
            price_val = float(cached_entry["price"])
            if price_val > 0 and age_days == 0 and cached_entry.get("source") == "live":
                return {
                    "crop": norm_crop,
                    "mandi": norm_mandi,
                    "price": price_val,
                    "price_used": price_val,
                    "price_source": "live",
                    "status": "Live Today",
                    "price_date": c_dt.strftime("%d/%m/%Y"),
                    "trend_text": _calc_trend(cache_data, key, price_val),
                }
            if price_val > 0 and 0 <= age_days <= 7:
                lbl_dt = c_dt.strftime("%d %b")
                return {
                    "crop": norm_crop,
                    "mandi": norm_mandi,
                    "price": price_val,
                    "price_used": price_val,
                    "price_source": "cached",
                    "status": f"Cached - {lbl_dt}",
                    "price_date": c_dt.strftime("%d/%m/%Y"),
                    "trend_text": _calc_trend(cache_data, key, price_val),
                }
        except Exception:
            pass

    # Level 3: MSP fallback
    msp_map = _load_msp()
    msp_val = float(msp_map.get(norm_crop, 0))
    if msp_val <= 0:
        # Fallback for crops outside the 10-crop list using crops.json MSP
        crops_json_path = os.path.join(BASE_DIR, "crops.json")
        if os.path.exists(crops_json_path):
            with open(crops_json_path, encoding="utf-8") as f:
                for c in json.load(f).get("crops", []):
                    if c["crop_name"].lower() == crop.lower():
                        msp_val = float(c.get("msp_price_per_kg_inr", 25))
                        break
    if msp_val <= 0:
        msp_val = 25.0

    return {
        "crop": norm_crop,
        "mandi": norm_mandi,
        "price": msp_val,
        "price_used": msp_val,
        "price_source": "msp",
        "status": "MSP Price",
        "price_date": today_dt.strftime("%d/%m/%Y"),
        "trend_text": "No trend yet",
    }


def get_all_prices(mandi: str = "Chengalpattu") -> dict:
    """Return current prices for all 10 target crops at the specified mandi."""
    cache_data = _load_cache()
    if _is_cache_stale(cache_data, hours=6):
        refresh_prices()
    items = [get_live_price(c, mandi) for c in TARGET_CROPS]
    return {
        "mandi": _normalize_mandi(mandi),
        "last_refreshed": _load_cache().get("last_refreshed"),
        "items": items,
    }
