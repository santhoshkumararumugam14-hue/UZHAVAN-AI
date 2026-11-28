"""
Uzhavan AI — Live Weather & 7-Day Graph Data (weather_live.py)
Uses OpenWeatherMap API (with WEATHER_API_KEY from .env) and falls back to
Open-Meteo when WEATHER_API_KEY is not configured.
If network/API fails, returns available=False with no fake data.
"""

import os
import json
from datetime import datetime
import urllib.request
import urllib.parse

from district_helper import get_district_info

BASE_DIR = os.path.dirname(__file__)
DISTRICTS_LATLON_PATH = os.path.join(BASE_DIR, "districts_latlon.json")


def _load_env_key(key_name: str) -> str:
    val = os.environ.get(key_name, "").strip()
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
                    if k.strip() == key_name:
                        cleaned = v.strip().strip('"').strip("'")
                        if cleaned and cleaned != "PASTE_YOUR_KEY_HERE":
                            return cleaned
        except Exception:
            pass
    return ""


def _resolve_lat_lon(district: str, state: str = "Tamil Nadu") -> tuple[float | None, float | None, str]:
    if state == "Tamil Nadu":
        info = get_district_info(district)
        if info and info.get("lat") is not None and info.get("lon") is not None:
            return float(info["lat"]), float(info["lon"]), info["district"]

    if os.path.exists(DISTRICTS_LATLON_PATH):
        try:
            with open(DISTRICTS_LATLON_PATH, encoding="utf-8") as f:
                ll = json.load(f)
            st_map = (ll.get("states") or {}).get(state) or {}
            if district in st_map:
                return float(st_map[district]["lat"]), float(st_map[district]["lon"]), district
            for k, v in st_map.items():
                if k.lower() == district.strip().lower():
                    return float(v["lat"]), float(v["lon"]), k
        except Exception:
            pass
    return None, None, district


def _fetch_json(url: str, timeout: int = 8) -> dict:
    req = urllib.request.Request(url, headers={"User-Agent": "UzhavanAI/1.0"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _fetch_openweathermap(lat: float, lon: float, api_key: str, label: str) -> dict:
    cur_url = (
        f"https://api.openweathermap.org/data/2.5/weather?"
        f"lat={lat}&lon={lon}&units=metric&appid={urllib.parse.quote(api_key)}"
    )
    fc_url = (
        f"https://api.openweathermap.org/data/2.5/forecast?"
        f"lat={lat}&lon={lon}&units=metric&appid={urllib.parse.quote(api_key)}"
    )
    cur = _fetch_json(cur_url)
    fc = _fetch_json(fc_url)

    today_temp = round(float(cur["main"]["temp"]), 1)
    humidity = int(cur["main"]["humidity"])

    daily_buckets: dict[str, dict] = {}
    for item in fc.get("list", []):
        dt_txt = item.get("dt_txt", "")[:10]
        if not dt_txt:
            continue
        b = daily_buckets.setdefault(dt_txt, {"temps": [], "pops": [], "rain": 0.0})
        b["temps"].append(float(item["main"]["temp"]))
        b["pops"].append(float(item.get("pop", 0.0)) * 100.0)
        b["rain"] += float((item.get("rain") or {}).get("3h", 0.0))

    forecast_7d = []
    for dt_str in sorted(daily_buckets.keys())[:7]:
        b = daily_buckets[dt_str]
        dt_obj = datetime.strptime(dt_str, "%Y-%m-%d")
        forecast_7d.append({
            "date": dt_str,
            "date_label": dt_obj.strftime("%d %b"),
            "temp_c": round(max(b["temps"]), 1),
            "rain_pct": int(round(max(b["pops"]))),
            "precip_mm": round(b["rain"], 1),
        })

    today_rain_pct = forecast_7d[0]["rain_pct"] if forecast_7d else 0
    delay_sowing = any(d["rain_pct"] > 60 for d in forecast_7d[:2])
    return {
        "available": True,
        "district": label,
        "today_temp_c": today_temp,
        "humidity": humidity,
        "rain_pct": today_rain_pct,
        "delay_sowing_2_days": delay_sowing,
        "delay_message": "Delay Sowing 2 Days" if delay_sowing else "",
        "forecast_7d": forecast_7d,
        "source": "OpenWeatherMap Live API",
        "fetch_time": datetime.now().strftime("%d/%m/%Y %I:%M %p"),
    }


def _fetch_open_meteo(lat: float, lon: float, label: str) -> dict:
    url = (
        f"https://api.open-meteo.com/v1/forecast?"
        f"latitude={lat}&longitude={lon}"
        f"&current=temperature_2m,relative_humidity_2m,precipitation"
        f"&daily=temperature_2m_max,precipitation_probability_max,precipitation_sum"
        f"&timezone=Asia%2FKolkata&forecast_days=7"
    )
    data = _fetch_json(url)
    cur = data.get("current") or {}
    daily = data.get("daily") or {}
    times = daily.get("time") or []
    temps = daily.get("temperature_2m_max") or []
    pops = daily.get("precipitation_probability_max") or []
    precs = daily.get("precipitation_sum") or []

    forecast_7d = []
    for i, dt_str in enumerate(times[:7]):
        dt_obj = datetime.strptime(dt_str, "%Y-%m-%d")
        t_val = round(float(temps[i]), 1) if i < len(temps) and temps[i] is not None else 0.0
        p_val = int(round(float(pops[i]))) if i < len(pops) and pops[i] is not None else 0
        r_val = round(float(precs[i]), 1) if i < len(precs) and precs[i] is not None else 0.0
        forecast_7d.append({
            "date": dt_str,
            "date_label": dt_obj.strftime("%d %b"),
            "temp_c": t_val,
            "rain_pct": p_val,
            "precip_mm": r_val,
        })

    today_temp = round(float(cur.get("temperature_2m", forecast_7d[0]["temp_c"] if forecast_7d else 0.0)), 1)
    humidity = int(round(float(cur.get("relative_humidity_2m", 0))))
    today_rain_pct = forecast_7d[0]["rain_pct"] if forecast_7d else 0
    delay_sowing = any(d["rain_pct"] > 60 for d in forecast_7d[:2])

    return {
        "available": True,
        "district": label,
        "today_temp_c": today_temp,
        "humidity": humidity,
        "rain_pct": today_rain_pct,
        "delay_sowing_2_days": delay_sowing,
        "delay_message": "Delay Sowing 2 Days" if delay_sowing else "",
        "forecast_7d": forecast_7d,
        "source": "Open-Meteo Live Weather API",
        "fetch_time": datetime.now().strftime("%d/%m/%Y %I:%M %p"),
    }


def get_weather(district: str, state: str = "Tamil Nadu") -> dict:
    """
    Return Today Temp, Humidity, Rain %, 7-Day Forecast, and Sowing Delay alert.
    Uses OpenWeatherMap when WEATHER_API_KEY is set, otherwise Open-Meteo.
    Returns available=False with no fake data if API/network fails.
    """
    lat, lon, label = _resolve_lat_lon(district, state)
    if lat is None or lon is None:
        return {
            "available": False,
            "district": district,
            "error": "Live Data Not Available - Weather Unavailable",
            "forecast_7d": [],
        }

    api_key = _load_env_key("WEATHER_API_KEY")
    if api_key:
        try:
            return _fetch_openweathermap(lat, lon, api_key, label)
        except Exception:
            pass

    try:
        return _fetch_open_meteo(lat, lon, label)
    except Exception:
        return {
            "available": False,
            "district": label,
            "error": "Live Data Not Available - Weather Unavailable",
            "forecast_7d": [],
        }
