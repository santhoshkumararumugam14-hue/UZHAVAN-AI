"""
Uzhavan AI — Unified Crop Recommendation Engine (recommend.py)
Implements:
- Season filter from Sowing Date month (6-9 Kharif, 10-2 Rabi, 3-5 Summer)
- Strict affordability budget filter (cost_per_acre * acres <= budget)
- Single unified timeline (Today -> +14d Sowing Window -> +duration Harvest Window, dd/mm/yyyy)
- Exact scoring: (Soil * 0.3) + (Water * 0.3) + (Profit * 0.4)
- Mandi price chain: eNAM/Agmarknet -> Last available cache (<=7 days) -> CACP MSP Price
- Per-crop Climate Risk + Weather Action advice (replaces Festival section)
"""

import os
import json
from datetime import date, datetime, timedelta

from intelligence_service import (
    fmt_dmy,
    get_district_coordinates,
    get_live_weather,
    fetch_10yr_archive,
    get_harvest_weather_outlook,
)
from mandi_live import get_live_price
from demand import apply_festival_demand
from district_helper import get_mandi_for_district
from price_history import append_price

WATER_RANK = {"low": 1, "medium": 2, "high": 3}
CROPS_JSON_PATH = os.path.join(os.path.dirname(__file__), "crops.json")
CROP_DATA_JSON_PATH = os.path.join(os.path.dirname(__file__), "crop_data.json")
MANDI_CACHE_PATH = os.path.join(os.path.dirname(__file__), "mandi_cache.json")


def _load_crop_data() -> dict:
    if not os.path.exists(CROP_DATA_JSON_PATH):
        return {}
    try:
        with open(CROP_DATA_JSON_PATH, encoding="utf-8") as f:
            return (json.load(f) or {}).get("crops", {})
    except Exception:
        return {}


def load_crops_master() -> list[dict]:
    with open(CROPS_JSON_PATH, encoding="utf-8") as f:
        data = json.load(f)
    return data.get("crops", [])


def get_season_from_date(dt: date) -> str:
    """Months 6,7,8,9 = Kharif; 10,11,12,1,2 = Rabi; 3,4,5 = Summer."""
    m = dt.month
    if m in (6, 7, 8, 9):
        return "Kharif"
    if m in (10, 11, 12, 1, 2):
        return "Rabi"
    return "Summer"


def _get_cached_mandi_price(crop_name: str, state: str) -> dict | None:
    """Return cached price if <= 7 days old."""
    if not os.path.exists(MANDI_CACHE_PATH):
        return None
    try:
        with open(MANDI_CACHE_PATH, encoding="utf-8") as f:
            cache = json.load(f)
        entry = cache.get(f"{state}:{crop_name}") or cache.get(crop_name)
        if not entry:
            return None
        cached_dt = date.fromisoformat(entry["date"][:10])
        if (date.today() - cached_dt).days <= 7:
            return entry
    except Exception:
        pass
    return None


def resolve_mandi_price(crop: dict, state: str, district: str) -> dict:
    """
    3-Level Mandi Price via mandi_live.py:
      1. Live today from Agmarknet (eNAM)
      2. Cached price <= 7 days old
      3. CACP MSP 2024-25
    Never returns blank, 0, or null.
    """
    mapped_mandi = (get_mandi_for_district(district) if state == "Tamil Nadu" else None) or district
    info = get_live_price(crop["crop_name"], mapped_mandi)
    if info["price_source"] == "live":
        append_price(crop["crop_name"], info["mandi"], date.today().isoformat(), info["price_used"])
    return {
        "price_per_kg": info["price_used"],
        "price_used": info["price_used"],
        "price_source": info["price_source"],
        "mandi_name": info["mandi"],
        "price_date": info["price_date"],
        "status": info["status"],
        "trend_text": info["trend_text"],
        "label": info["status"],
        "source": f"{info['mandi']} Mandi ({info['status']}, {info['price_date']})",
        "live": info["price_source"] == "live",
    }


def get_weather_action(live_weather: dict) -> dict:
    """Current Weather + 7-day rain + one-line actionable sowing advice."""
    if not live_weather.get("available"):
        return {
            "available": False,
            "advice": "Weather data unavailable — check local soil moisture before sowing.",
            "rain_7d_mm": None,
        }
    rain_7d = live_weather.get("total_7day_precipitation_mm")
    rain_val = float(rain_7d) if rain_7d is not None else 0.0
    if rain_val > 25.0:
        advice = "Good rain coming, sow after 2 days once excess water drains."
    elif rain_val >= 5.0:
        advice = "Moderate rain expected, good soil moisture for sowing."
    else:
        advice = "Low rain, need irrigation before and after sowing."

    return {
        "available": True,
        "temp_c": live_weather["current"].get("temp_c"),
        "humidity_pct": live_weather["current"].get("humidity_pct"),
        "wind_kmh": live_weather["current"].get("wind_speed_10m"),
        "rain_7d_mm": round(rain_val, 1),
        "advice": advice,
        "source": live_weather["source"],
        "retrieved_at": live_weather["retrieved_at"],
    }


def compute_crop_climate_risk(crop: dict, avg_rain_mm: float | None) -> str:
    """
    Per-crop Climate Risk:
    - High water crop & avg rainfall < 10mm -> High Risk
    - Groundnut & avg rainfall > 30mm -> Rot Risk
    - Else -> Low Risk
    """
    if avg_rain_mm is None:
        return "Low Risk (Baseline)"
    if crop["water_need"].lower() == "high" and avg_rain_mm < 10.0:
        return "High Risk (Needs High Water, Low Rainfall)"
    if "groundnut" in crop["crop_name"].lower() and avg_rain_mm > 30.0:
        return "Rot Risk (Excess Rainfall for Groundnut)"
    return "Low Risk"


def recommend_crops(state: str, district: str, soil: str, water: str, season_input: str, budget: float, acreage: float, sowing_dt: date):
    """
    Main recommendation pipeline:
    1. Derive current season from sowing_dt.month
    2. Filter by state, season == current_season, and total_cost <= budget
    3. Resolve price (eNAM -> Last available -> MSP Price) & calculate profit
    4. Compute Soil (0.3), Water (0.3), Profit (0.4) scores + explanations
    5. Compute unified single timeline (dd/mm/yyyy) & per-crop climate risk
    """
    current_season = get_season_from_date(sowing_dt)
    geo = get_district_coordinates(state, district)
    live_weather = (
        get_live_weather(geo["lat"], geo["lon"], geo["label"], state=state, district=geo["district"])
        if geo.get("available")
        else {"available": False, "error": geo.get("error", "District coordinates not available"), "reason": geo.get("reason", "District coordinates not available")}
    )
    weather_action = get_weather_action(live_weather)

    crops_master = load_crops_master()
    eligible = []

    for crop in crops_master:
        if state not in crop.get("suitable_states", []):
            continue
        if crop.get("season") != current_season:
            continue
        total_cost = round(crop["cost_per_acre_inr"] * acreage)
        if total_cost > budget:
            continue

        price_info = resolve_mandi_price(crop, state, district)
        active_price = price_info["price_per_kg"]
        gross_revenue = round(crop["yield_per_acre_kg"] * active_price * acreage)
        estimated_profit = round(gross_revenue - total_cost)

        eligible.append({
            "crop": crop,
            "total_cost": total_cost,
            "gross_revenue": gross_revenue,
            "estimated_profit": estimated_profit,
            "price_info": price_info,
        })

    if not eligible:
        return [], geo, live_weather, weather_action, current_season

    # Fetch 10-year ERA5 archive once if any crop's harvest falls beyond 7-day forecast
    archive_data = None
    if live_weather.get("available"):
        horizon_end = date.fromisoformat(live_weather.get("forecast_horizon_end_iso", live_weather["forecast_horizon_end"]))
        if any((sowing_dt + timedelta(days=e["crop"]["duration_days"])) > horizon_end for e in eligible):
            archive_data = fetch_10yr_archive(geo["lat"], geo["lon"])

    max_profit = max(e["estimated_profit"] for e in eligible)
    user_water_rank = WATER_RANK.get(water.lower(), 2)

    crop_data_map = _load_crop_data()
    ranked = []
    for item in eligible:
        crop = item["crop"]
        duration = int(crop["duration_days"])
        cd_entry = crop_data_map.get(crop["crop_name"]) or {}
        cost_breakdown = cd_entry.get("cost_breakdown") or {
            "seed": round(crop["cost_per_acre_inr"] * 0.15),
            "fertilizer": round(crop["cost_per_acre_inr"] * 0.25),
            "labour": round(crop["cost_per_acre_inr"] * 0.43),
            "other": crop["cost_per_acre_inr"] - (
                round(crop["cost_per_acre_inr"] * 0.15)
                + round(crop["cost_per_acre_inr"] * 0.25)
                + round(crop["cost_per_acre_inr"] * 0.43)
            ),
        }
        cost_source = cd_entry.get("source", "TNAU 2024")

        # Single Unified Timeline (dd/mm/yyyy)
        sow_start = sowing_dt
        sow_end = sowing_dt + timedelta(days=14)
        harv_start = sow_start + timedelta(days=duration)
        harv_end = sow_end + timedelta(days=duration)

        # 3-Level Soil Scoring: 10 (Exact), 7 (Partial Loam compatibility), 4 (Mismatch)
        user_soil_l = soil.lower()
        crop_soils_l = [s.lower() for s in crop["soils"]]
        soil_note = ""

        if user_soil_l in crop_soils_l:
            soil_score = 10
        elif (
            (user_soil_l == "clay" and "loamy" in crop_soils_l)
            or (user_soil_l == "sandy" and ("sandy loamy" in crop_soils_l or ("sandy" in crop_soils_l and "loamy" in crop_soils_l)))
            or (user_soil_l == "red" and ("red loamy" in crop_soils_l or ("red" in crop_soils_l and "loamy" in crop_soils_l)))
        ):
            soil_score = 7
            soil_note = f"Can grow in {soil} Loam with good drainage."
        else:
            soil_score = 4
            soil_note = f"Soil mismatch: prefers {', '.join(crop['soils'])}."

        crop_water_rank = WATER_RANK.get(crop["water_need"].lower(), 2)
        water_match = user_water_rank >= crop_water_rank
        water_score = 10 if water_match else 3

        if max_profit > 0 and item["estimated_profit"] > 0:
            profit_score = round((item["estimated_profit"] / max_profit) * 10.0, 1)
        else:
            profit_score = 0.0

        final_score = round((soil_score * 0.3) + (water_score * 0.3) + (profit_score * 0.4), 2)

        # Why this rank explanation
        mismatch_notes = []
        if soil_note:
            mismatch_notes.append(soil_note)
        if not water_match:
            mismatch_notes.append(f"Water mismatch: needs {crop['water_need']} water (you selected {water}).")
        if not mismatch_notes:
            mismatch_notes.append(f"Strong match for {soil} soil and {water} water availability.")

        # Harvest Weather / Climate Outlook & Per-Crop Climate Risk
        weather_outlook = get_harvest_weather_outlook(harv_start, live_weather, archive_data)
        avg_rain = None
        if weather_outlook.get("available"):
            if weather_outlook["mode"] == "historical_climate":
                avg_rain = weather_outlook["summary_10y"]["avg_rainfall_mm"]
            elif weather_outlook["mode"] == "live_forecast":
                avg_rain = weather_outlook.get("total_precip_mm")
        elif weather_action.get("available"):
            avg_rain = weather_action.get("rain_7d_mm")

        climate_risk = compute_crop_climate_risk(crop, avg_rain)

        ranked.append({
            "crop_name": crop["crop_name"],
            "season": crop["season"],
            "primary_score": final_score,
            "final_score": final_score,
            "soil_score": soil_score,
            "water_score": water_score,
            "profit_score": profit_score,
            "why_notes": " ".join(mismatch_notes),
            "soils_list": ", ".join(crop["soils"]),
            "soil_type": ", ".join(crop["soils"]),
            "water_need": crop["water_need"],
            "duration_days": duration,
            "duration_source": crop["duration_source"],
            "sowing_date": fmt_dmy(sow_start),
            "sowing_end": fmt_dmy(sow_end),
            "sowing_window": f"{fmt_dmy(sow_start)} to {fmt_dmy(sow_end)}",
            "harvest_date": fmt_dmy(harv_start),
            "harvest_end": fmt_dmy(harv_end),
            "harvest_window": f"{fmt_dmy(harv_start)} to {fmt_dmy(harv_end)}",
            "cost_per_acre": crop["cost_per_acre_inr"],
            "yield_per_acre": crop["yield_per_acre_kg"],
            "cost_breakdown": cost_breakdown,
            "cost_source": cost_source,
            "profit_per_acre": round(item["estimated_profit"] / acreage) if acreage > 0 else item["estimated_profit"],
            "revenue_per_acre": round(item["gross_revenue"] / acreage) if acreage > 0 else item["gross_revenue"],
            "total_cost": item["total_cost"],
            "gross_revenue": item["gross_revenue"],
            "estimated_profit": item["estimated_profit"],
            "acreage": acreage,
            "price_per_kg": item["price_info"]["price_per_kg"],
            "price_used": item["price_info"]["price_used"],
            "price_source_code": item["price_info"]["price_source"],
            "mandi_name": item["price_info"]["mandi_name"],
            "price_date": item["price_info"]["price_date"],
            "price_status": item["price_info"]["status"],
            "price_trend": item["price_info"]["trend_text"],
            "price_label": item["price_info"]["label"],
            "price_source": item["price_info"]["source"],
            "weather_outlook": weather_outlook,
            "climate_risk": climate_risk,
            "score_breakdown": [
                {"component": "Soil Score (30% weight)", "value": f"{soil_score}/10", "source": f"Compatible soils: {', '.join(crop['soils'])}"},
                {"component": "Water Score (30% weight)", "value": f"{water_score}/10", "source": f"Crop water need: {crop['water_need']} vs Farmer: {water}"},
                {"component": "Profit Score (40% weight)", "value": f"{profit_score}/10", "source": f"Est. Profit Rs.{item['estimated_profit']:,} ({item['price_info']['label']})"},
                {"component": "Primary Weighted Score", "value": f"{final_score}/10", "source": "0.3*Soil + 0.3*Water + 0.4*Profit"},
            ],
        })

    # Step 1 Primary Top 5
    ranked.sort(key=lambda x: (x["primary_score"], x["estimated_profit"]), reverse=True)
    top5_primary = ranked[:5]

    # Step 2 Secondary Festival + Market Demand Layer (on Top 5 only)
    final_ranked = apply_festival_demand(top5_primary)
    return final_ranked, geo, live_weather, weather_action, current_season
