"""
Uzhavan AI — Harvest-Time Forecast, Demand, and Supply-Risk Intelligence Module
Strict Real-Data-Only Policy:
- Weather & Historical Climate: Open-Meteo Geocoding, Forecast (16-day), and ERA5 Archive APIs
- Festival / Holiday Calendar: Python `holidays` (Government of India official gazette calendar)
- Mandi Arrivals & Prices: Official data.gov.in Agmarknet API (when DATA_GOV_API_KEY is configured)
- Never fabricates fallback numbers; returns explicit "Live Data Not Available" states.
"""

import os
import json
import logging
import statistics
import urllib.request
import urllib.parse
from datetime import datetime, date, timedelta

try:
    import holidays as py_holidays
except ImportError:
    py_holidays = None


HTTP_TIMEOUT = 10
USER_AGENT = "UzhavanAI/2.0"
logger = logging.getLogger("uzhavan")


def fmt_dmy(val) -> str:
    """Format a date object or YYYY-MM-DD string as DD/MM/YYYY."""
    if isinstance(val, datetime):
        return val.strftime("%d/%m/%Y")
    if isinstance(val, date):
        return val.strftime("%d/%m/%Y")
    if isinstance(val, str):
        try:
            return date.fromisoformat(val[:10]).strftime("%d/%m/%Y")
        except ValueError:
            return val
    return str(val)


def _fetch_json(url: str) -> dict | list | None:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=HTTP_TIMEOUT) as resp:
        return json.loads(resp.read().decode("utf-8"))


# ---------------------------------------------------------------------------
# 1. District Coordinates Lookup (districts_latlon.json)
# ---------------------------------------------------------------------------
_LATLON_CACHE = None


def _load_latlon_data() -> dict:
    global _LATLON_CACHE
    if _LATLON_CACHE is None:
        path = os.path.join(os.path.dirname(__file__), "districts_latlon.json")
        with open(path, encoding="utf-8") as f:
            _LATLON_CACHE = json.load(f)
    return _LATLON_CACHE


def get_district_coordinates(state: str, district: str) -> dict:
    """
    Resolve State + District coordinates strictly from districts_latlon.json.
    Never silently falls back to another district if missing.
    """
    retrieved_at = datetime.now().strftime("%Y-%m-%d %H:%M IST")
    try:
        data = _load_latlon_data()
        states = data.get("states") or {}
        aliases = (data.get("_aliases") or {}).get(state, {})

        state_dists = states.get(state)
        if not state_dists:
            return {
                "available": False,
                "error": "District coordinates not available",
                "reason": f"State '{state}' not found in districts_latlon.json.",
                "retrieved_at": retrieved_at,
            }

        # Exact match or explicit alias match
        target = district.strip()
        if target not in state_dists:
            alias_target = aliases.get(target.lower())
            if alias_target and alias_target in state_dists:
                target = alias_target
            else:
                # Case-insensitive exact match within same state
                ci_map = {k.lower(): k for k in state_dists.keys()}
                target = ci_map.get(target.lower(), "")

        if not target or target not in state_dists:
            return {
                "available": False,
                "error": "District coordinates not available",
                "reason": f"Coordinates not found for '{district}' in '{state}'.",
                "retrieved_at": retrieved_at,
            }

        entry = state_dists[target]
        return {
            "available": True,
            "state": state,
            "district": target,
            "lat": float(entry["lat"]),
            "lon": float(entry["lon"]),
            "resolved_name": target,
            "admin1": state,
            "label": entry.get("label", f"{target}, {state}"),
            "source": entry.get("source", "districts_latlon.json"),
            "retrieved_at": retrieved_at,
        }
    except Exception as exc:
        return {
            "available": False,
            "error": "District coordinates not available",
            "reason": f"Failed to read districts_latlon.json ({type(exc).__name__}).",
            "retrieved_at": retrieved_at,
        }


def geocode_district(district: str, state: str) -> dict:
    """Backward-compatible wrapper pointing to districts_latlon.json lookup."""
    return get_district_coordinates(state, district)


# ---------------------------------------------------------------------------
# 2. Live Current & 7-Day Weather Forecast (Open-Meteo Forecast API)
# ---------------------------------------------------------------------------
def get_live_weather(
    lat: float,
    lon: float,
    resolved_location: str,
    state: str = "",
    district: str = "",
) -> dict:
    """Fetch current conditions and 7-day daily forecast from Open-Meteo."""
    retrieved_at = datetime.now().strftime("%Y-%m-%d %H:%M IST")
    try:
        url = (
            f"https://api.open-meteo.com/v1/forecast?"
            f"latitude={lat}&longitude={lon}"
            f"&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m"
            f"&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code"
            f"&forecast_days=7&timezone=auto"
        )
        req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
        with urllib.request.urlopen(req, timeout=HTTP_TIMEOUT) as resp:
            if resp.status != 200:
                return {
                    "available": False,
                    "error": "Weather API Failed",
                    "reason": f"Open-Meteo returned HTTP {resp.status}.",
                    "source": "Open-Meteo",
                    "retrieved_at": retrieved_at,
                }
            data = json.loads(resp.read().decode("utf-8"))

        current = data.get("current") or {}
        daily = data.get("daily") or {}
        times = daily.get("time") or []
        if not times or current.get("temperature_2m") is None:
            return {
                "available": False,
                "error": "Weather data unavailable",
                "reason": "Open-Meteo returned incomplete current or daily data.",
                "source": "Open-Meteo",
                "source_url": "https://open-meteo.com/en/docs",
                "retrieved_at": retrieved_at,
            }

        daily_map = {}
        daily_list = []
        tmax_list = daily.get("temperature_2m_max") or []
        tmin_list = daily.get("temperature_2m_min") or []
        prec_list = daily.get("precipitation_sum") or []
        wcode_list = daily.get("weather_code") or []

        valid_precips = []
        for idx, d_str in enumerate(times):
            tmax_v = tmax_list[idx] if idx < len(tmax_list) else None
            tmin_v = tmin_list[idx] if idx < len(tmin_list) else None
            prec_v = prec_list[idx] if idx < len(prec_list) else None
            wc_v = wcode_list[idx] if idx < len(wcode_list) else None
            if prec_v is not None:
                valid_precips.append(float(prec_v))
            row = {
                "date": d_str,
                "temp_max": tmax_v,
                "temp_min": tmin_v,
                "precip_mm": prec_v,
                "precipitation_sum": prec_v,
                "weather_code": wc_v,
            }
            daily_map[d_str] = row
            daily_list.append(row)

        total_7day_precip = round(sum(valid_precips), 1) if valid_precips else None

        return {
            "available": True,
            "district": district or resolved_location.split(",")[0].strip(),
            "state": state,
            "resolved_location": resolved_location,
            "latitude": lat,
            "longitude": lon,
            "lat": lat,
            "lon": lon,
            "retrieval_timestamp": datetime.now().strftime("%d/%m/%Y %H:%M IST"),
            "retrieved_at": datetime.now().strftime("%d/%m/%Y %H:%M IST"),
            "current": {
                "temp_c": current.get("temperature_2m"),
                "temperature_2m": current.get("temperature_2m"),
                "humidity_pct": current.get("relative_humidity_2m"),
                "relative_humidity_2m": current.get("relative_humidity_2m"),
                "precip_mm": current.get("precipitation"),
                "precipitation": current.get("precipitation"),
                "weather_code": current.get("weather_code"),
                "wind_speed_10m": current.get("wind_speed_10m"),
                "time": current.get("time"),
            },
            "forecast_start": fmt_dmy(times[0]),
            "forecast_horizon_end": fmt_dmy(times[-1]),
            "forecast_start_iso": times[0],
            "forecast_horizon_end_iso": times[-1],
            "forecast_days_count": len(times),
            "daily": daily_map,
            "daily_forecast": daily_list,
            "total_7day_precipitation_mm": total_7day_precip,
            "source": "Open-Meteo",
            "source_url": "https://open-meteo.com/en/docs",
            "limitation": "7-day Open-Meteo numerical weather forecast; accuracy decreases toward day 7.",
        }
    except Exception as exc:
        return {
            "available": False,
            "error": "Weather API Failed",
            "reason": f"Open-Meteo request failed ({type(exc).__name__}).",
            "source": "Open-Meteo",
            "source_url": "https://open-meteo.com/en/docs",
            "retrieved_at": retrieved_at,
        }


# ---------------------------------------------------------------------------
# 3. Historical 5-Year & 10-Year Climate Archive (Open-Meteo ERA5 Archive)
# ---------------------------------------------------------------------------
def fetch_10yr_archive(lat: float, lon: float) -> dict:
    """Fetch 10 years of daily ERA5 historical weather in one call for reuse across crops."""
    retrieved_at = datetime.now().strftime("%Y-%m-%d %H:%M IST")
    today = date.today()
    end_dt = today - timedelta(days=5)
    start_dt = date(end_dt.year - 10, 1, 1)
    try:
        url = (
            f"https://archive-api.open-meteo.com/v1/archive?"
            f"latitude={lat}&longitude={lon}"
            f"&start_date={start_dt.isoformat()}&end_date={end_dt.isoformat()}"
            f"&daily=temperature_2m_max,temperature_2m_min,precipitation_sum"
            f"&timezone=Asia%2FKolkata"
        )
        data = _fetch_json(url)
        daily = data.get("daily") or {}
        times = daily.get("time") or []
        if not times:
            return {
                "available": False,
                "reason": "Historical weather archive returned no records.",
                "source": "Open-Meteo ERA5 Historical Archive",
                "source_url": "https://archive-api.open-meteo.com",
                "retrieved_at": retrieved_at,
            }

        records = {}
        tmax = daily.get("temperature_2m_max") or []
        tmin = daily.get("temperature_2m_min") or []
        prec = daily.get("precipitation_sum") or []
        for i, d_str in enumerate(times):
            records[d_str] = {
                "tmax": tmax[i] if i < len(tmax) else None,
                "tmin": tmin[i] if i < len(tmin) else None,
                "prec": prec[i] if i < len(prec) else None,
            }

        return {
            "available": True,
            "records": records,
            "date_range": f"{times[0]} to {times[-1]}",
            "source": "Open-Meteo ERA5 Historical Reanalysis Archive",
            "source_url": "https://archive-api.open-meteo.com",
            "retrieved_at": retrieved_at,
        }
    except Exception as exc:
        return {
            "available": False,
            "reason": f"Historical weather archive unavailable ({type(exc).__name__}).",
            "source": "Open-Meteo ERA5 Historical Archive",
            "source_url": "https://archive-api.open-meteo.com",
            "retrieved_at": retrieved_at,
        }


def _summarize_years(archive_records: dict, harvest_dt: date, num_years: int) -> dict | None:
    """Summarize +/- 7-day harvest-window climate across `num_years` prior completed years."""
    current_yr = date.today().year
    yearly_rain = []
    yearly_mean_temp = []
    all_tmax = []
    all_tmin = []
    heavy_rain_years = 0
    heat_risk_years = 0
    years_used = []

    for offset in range(1, num_years + 1):
        yr = current_yr - offset
        try:
            anchor = date(yr, harvest_dt.month, harvest_dt.day)
        except ValueError:
            # Handle Feb 29 leap year gracefully
            anchor = date(yr, harvest_dt.month, 28)

        win_rain = 0.0
        win_temps = []
        win_max_t = -999.0
        win_min_t = 999.0
        had_heavy = False
        valid_days = 0

        for delta in range(-7, 8):
            d_str = (anchor + timedelta(days=delta)).isoformat()
            rec = archive_records.get(d_str)
            if not rec:
                continue
            if rec["prec"] is not None:
                win_rain += rec["prec"]
                if rec["prec"] >= 64.5:  # IMD Heavy Rainfall threshold (>=64.5 mm/day)
                    had_heavy = True
            if rec["tmax"] is not None and rec["tmin"] is not None:
                win_temps.append((rec["tmax"] + rec["tmin"]) / 2.0)
                win_max_t = max(win_max_t, rec["tmax"])
                win_min_t = min(win_min_t, rec["tmin"])
                valid_days += 1

        if valid_days >= 10:
            years_used.append(yr)
            yearly_rain.append(round(win_rain, 1))
            yearly_mean_temp.append(round(statistics.mean(win_temps), 1))
            all_tmax.append(win_max_t)
            all_tmin.append(win_min_t)
            if had_heavy:
                heavy_rain_years += 1
            if win_max_t >= 40.0:  # IMD Heatwave threshold (>=40 C plains)
                heat_risk_years += 1

    if len(years_used) < max(3, num_years - 2):
        return None

    avg_rain = round(statistics.mean(yearly_rain), 1)
    dry_years = sum(1 for r in yearly_rain if avg_rain > 0 and r < 0.5 * avg_rain)
    wet_years = sum(1 for r in yearly_rain if avg_rain > 0 and r > 1.5 * avg_rain)

    return {
        "years_count": len(years_used),
        "year_range": f"{min(years_used)}–{max(years_used)}",
        "avg_rainfall_mm": avg_rain,
        "rainfall_range_mm": f"{min(yearly_rain)} – {max(yearly_rain)} mm",
        "avg_temp_c": round(statistics.mean(yearly_mean_temp), 1),
        "temp_range_c": f"{round(min(all_tmin), 1)} – {round(max(all_tmax), 1)} °C",
        "unusually_wet_years": max(wet_years, heavy_rain_years),
        "unusually_dry_years": dry_years,
        "heat_risk_years": heat_risk_years,
    }


def get_harvest_weather_outlook(
    harvest_dt: date,
    live_weather: dict,
    archive_data: dict | None,
) -> dict:
    """
    Determine whether harvest_dt is inside live forecast horizon or requires
    5-year & 10-year historical climate analysis. Never fakes a future forecast.
    """
    if not live_weather.get("available"):
        return {
            "available": False,
            "mode": "unavailable",
            "label": "Live Data Not Available",
            "reason": live_weather.get("reason", "Live weather unavailable."),
        }

    horizon_end = date.fromisoformat(live_weather.get("forecast_horizon_end_iso", live_weather["forecast_horizon_end"]))
    forecast_start = date.fromisoformat(live_weather.get("forecast_start_iso", live_weather["forecast_start"]))

    # Case A: Harvest date falls inside live forecast horizon
    if forecast_start <= harvest_dt <= horizon_end:
        window_days = []
        for delta in range(-2, 3):
            d_str = (harvest_dt + timedelta(days=delta)).isoformat()
            if d_str in live_weather["daily"]:
                row = live_weather["daily"][d_str]
                window_days.append({"date": d_str, **row})

        temps_max = [d["temp_max"] for d in window_days if d["temp_max"] is not None]
        temps_min = [d["temp_min"] for d in window_days if d["temp_min"] is not None]
        precs = [d["precip_mm"] for d in window_days if d["precip_mm"] is not None]

        total_rain = round(sum(precs), 1) if precs else None
        avg_tmax = round(statistics.mean(temps_max), 1) if temps_max else None
        avg_tmin = round(statistics.mean(temps_min), 1) if temps_min else None

        risk = "Low"
        if total_rain is not None and total_rain > 60:
            risk = "High (Heavy Rain Forecast)"
        elif avg_tmax is not None and avg_tmax >= 40.0:
            risk = "High (Heat Stress Forecast)"
        elif total_rain is not None and total_rain > 25:
            risk = "Moderate"

        return {
            "available": True,
            "mode": "live_forecast",
            "label": "Live harvest-period weather forecast.",
            "window_dates": f"{fmt_dmy(window_days[0]['date'])} to {fmt_dmy(window_days[-1]['date'])}" if window_days else fmt_dmy(harvest_dt),
            "avg_tmax_c": avg_tmax,
            "avg_tmin_c": avg_tmin,
            "total_precip_mm": total_rain,
            "risk_category": risk,
            "source": live_weather["source"],
            "source_url": live_weather["source_url"],
            "retrieved_at": live_weather["retrieved_at"],
            "limitation": live_weather["limitation"],
        }

    # Case B: Harvest date is beyond live forecast horizon -> Historical ERA5 Climate
    if not archive_data or not archive_data.get("available"):
        return {
            "available": False,
            "mode": "historical_unavailable",
            "label": "Live Data Not Available",
            "reason": (archive_data or {}).get(
                "reason",
                "Harvest date is beyond the 16-day live forecast horizon and historical archive is unavailable.",
            ),
        }

    summary_5y = _summarize_years(archive_data["records"], harvest_dt, 5)
    summary_10y = _summarize_years(archive_data["records"], harvest_dt, 10)

    if not summary_5y or not summary_10y:
        return {
            "available": False,
            "mode": "historical_incomplete",
            "label": "Live Data Not Available",
            "reason": "Historical weather coverage for the harvest window is incomplete (<5/10 years).",
        }

    # Transparent threshold-based climate risk (IMD heavy rain >=64.5mm, heat >=40C)
    anomaly_years = (
        summary_10y["unusually_wet_years"]
        + summary_10y["unusually_dry_years"]
        + summary_10y["heat_risk_years"]
    )
    if anomaly_years >= 4:
        climate_risk = "High"
    elif anomaly_years >= 2:
        climate_risk = "Moderate"
    else:
        climate_risk = "Low"

    return {
        "available": True,
        "mode": "historical_climate",
        "label": "Historical Climate Outlook",
        "summary_5y": summary_5y,
        "summary_10y": summary_10y,
        "climate_risk_category": climate_risk,
        "threshold_note": "Thresholds: IMD Heavy Rain (≥64.5 mm/day), IMD Heatwave (≥40.0 °C), Dry (<50% of 10-yr mean), Wet (>150% of 10-yr mean).",
        "source": archive_data["source"],
        "source_url": archive_data["source_url"],
        "date_range": archive_data["date_range"],
        "retrieved_at": archive_data["retrieved_at"],
        "limitation": "Historical 15-day harvest-window climate pattern based on verified ERA5 records.",
    }


# ---------------------------------------------------------------------------
# 4. Official Indian Holiday / Festival Calendar Context
# ---------------------------------------------------------------------------
def get_festival_context(harvest_dt: date) -> dict:
    """Check official Government of India holidays within +/- 14 days of harvest date."""
    retrieved_at = datetime.now().strftime("%Y-%m-%d %H:%M IST")
    if py_holidays is None:
        return {
            "available": False,
            "label": "Live Data Not Available",
            "reason": "Official Indian holiday calendar library is not installed.",
        }

    try:
        years_needed = sorted({(harvest_dt - timedelta(days=14)).year, (harvest_dt + timedelta(days=14)).year})
        in_holidays = py_holidays.India(years=years_needed)
        overlapping = []
        for delta in range(-14, 15):
            d = harvest_dt + timedelta(days=delta)
            if d in in_holidays:
                overlapping.append({"date": fmt_dmy(d), "name": in_holidays.get(d)})

        return {
            "available": True,
            "window": f"{fmt_dmy(harvest_dt - timedelta(days=14))} to {fmt_dmy(harvest_dt + timedelta(days=14))}",
            "festivals": overlapping,
            "note": "Observed official calendar overlap only — historical association, not guaranteed future demand.",
            "source": "Python holidays (Government of India Gazette Calendar)",
            "source_url": "https://pypi.org/project/holidays/",
            "retrieved_at": datetime.now().strftime("%d/%m/%Y %H:%M IST"),
        }
    except Exception as exc:
        return {
            "available": False,
            "label": "Live Data Not Available",
            "reason": f"Calendar lookup failed ({type(exc).__name__}).",
        }


# ---------------------------------------------------------------------------
# 5. Official Agmarknet Mandi Prices, Arrivals Proxy & Supply-Risk (data.gov.in)
# ---------------------------------------------------------------------------
def get_mandi_intelligence(crop_name: str, state: str, district: str) -> dict:
    """
    Fetch real mandi prices & arrivals from data.gov.in Agmarknet API if
    DATA_GOV_API_KEY and DATA_GOV_IN_RESOURCE_ID_MANDI are configured in .env.
    Never exposes technical env/API-key diagnostics to farmers.
    """
    retrieved_at = datetime.now().strftime("%Y-%m-%d %H:%M IST")
    api_key = os.getenv("DATA_GOV_API_KEY", "").strip()
    mandi_resource_id = os.getenv("DATA_GOV_IN_RESOURCE_ID_MANDI", "").strip()
    arrivals_resource_id = os.getenv("DATA_GOV_IN_RESOURCE_ID_ARRIVALS", "").strip()

    if not api_key or not mandi_resource_id:
        logger.warning(
            "Official Mandi API skipped: DATA_GOV_API_KEY or DATA_GOV_IN_RESOURCE_ID_MANDI not configured in .env."
        )
        return {
            "available": False,
            "label": "Official Mandi Data Unavailable",
            "reason": "Please try again later.",
            "source": "Government of India Agmarknet (data.gov.in)",
            "retrieved_at": retrieved_at,
        }

    try:
        params = urllib.parse.urlencode({
            "api-key": api_key,
            "format": "json",
            "limit": "100",
            "filters[state]": state,
            "filters[commodity]": crop_name,
        })
        url = f"https://api.data.gov.in/resource/{mandi_resource_id}?{params}"
        data = _fetch_json(url)
        records = (data or {}).get("records") or []
        if not records:
            return {
                "available": False,
                "label": "Official Mandi Data Unavailable",
                "reason": "Please try again later.",
                "source": "Government of India Agmarknet (data.gov.in)",
                "source_url": f"https://api.data.gov.in/resource/{mandi_resource_id}",
                "retrieved_at": retrieved_at,
            }

        # Parse real modal prices (Rs/Quintal -> Rs/kg) and arrivals if present
        prices = []
        arrivals = []
        dates = []
        markets = set()

        for rec in records:
            mp = rec.get("modal_price")
            ad = rec.get("arrival_date")
            mkt = rec.get("market")
            arr = rec.get("arrivals") or rec.get("arrival_quantity")
            if mp is not None:
                try:
                    prices.append(float(mp) / 100.0)
                except ValueError:
                    pass
            if arr is not None:
                try:
                    arrivals.append(float(arr))
                except ValueError:
                    pass
            if ad:
                dates.append(ad)
            if mkt:
                markets.add(mkt)

        # If arrivals_resource_id is separately configured and arrivals were absent
        if not arrivals and arrivals_resource_id:
            try:
                arr_url = f"https://api.data.gov.in/resource/{arrivals_resource_id}?{params}"
                arr_data = _fetch_json(arr_url)
                for rec in (arr_data or {}).get("records") or []:
                    val = rec.get("arrivals") or rec.get("arrival_quantity") or rec.get("quantity")
                    if val is not None:
                        try:
                            arrivals.append(float(val))
                        except ValueError:
                            pass
            except Exception as exc:
                logger.warning("Agmarknet arrivals resource fetch failed: %s", type(exc).__name__)

        if not prices:
            return {
                "available": False,
                "label": "Official Mandi Data Unavailable",
                "reason": "Please try again later.",
                "source": "Government of India Agmarknet (data.gov.in)",
                "source_url": f"https://api.data.gov.in/resource/{mandi_resource_id}",
                "retrieved_at": retrieved_at,
            }

        avg_price_kg = round(statistics.mean(prices), 2)
        recent_price_kg = round(prices[0], 2)
        trend_pct = round(((prices[0] - statistics.mean(prices)) / statistics.mean(prices)) * 100, 1) if statistics.mean(prices) > 0 else 0.0

        # Supply pressure & market-activity proxy only if arrivals quantity exists (>=5 records)
        supply_pressure = None
        market_activity_proxy = None
        if len(arrivals) >= 5:
            mean_arr = statistics.mean(arrivals)
            med_arr = statistics.median(arrivals)
            recent_arr = arrivals[0]
            ratio = recent_arr / mean_arr if mean_arr > 0 else 1.0
            if ratio >= 1.25:
                supply_pressure = "High Supply Pressure"
            elif ratio <= 0.8:
                supply_pressure = "Low Supply Pressure"
            else:
                supply_pressure = "Moderate Supply Pressure"

            market_activity_proxy = {
                "available": True,
                "recent_arrivals": round(recent_arr, 2),
                "mean_arrivals": round(mean_arr, 2),
                "median_arrivals": round(med_arr, 2),
                "record_count": len(arrivals),
                "proxy_statement": "Mandi arrivals volume is used as a market-activity indicator (not proof of total national production or actual consumer demand).",
            }

        return {
            "available": True,
            "record_count": len(records),
            "markets_count": len(markets),
            "sample_market": next(iter(markets)) if markets else district,
            "date_range": f"{min(dates)} to {max(dates)}" if dates else "Latest available",
            "avg_price_per_kg": avg_price_kg,
            "recent_price_per_kg": recent_price_kg,
            "trend_pct": trend_pct,
            "unit": "₹/kg (converted from ₹/quintal)",
            "supply_pressure": supply_pressure,
            "market_activity_proxy": market_activity_proxy,
            "source": "Government of India Agmarknet (data.gov.in)",
            "source_url": f"https://api.data.gov.in/resource/{mandi_resource_id}",
            "retrieved_at": retrieved_at,
        }
    except Exception as exc:
        logger.warning("Agmarknet API request failed: %s", type(exc).__name__)
        return {
            "available": False,
            "label": "Official Mandi Data Unavailable",
            "reason": "Please try again later.",
            "source": "Government of India Agmarknet (data.gov.in)",
            "retrieved_at": retrieved_at,
        }


# ---------------------------------------------------------------------------
# 6. Verified Crop Calendar (Sowing Window & Estimated Harvest Window)
# ---------------------------------------------------------------------------
_CALENDAR_CACHE = None


def _load_crop_calendar() -> dict:
    global _CALENDAR_CACHE
    if _CALENDAR_CACHE is None:
        path = os.path.join(os.path.dirname(__file__), "crop_calendar.json")
        with open(path, encoding="utf-8") as f:
            _CALENDAR_CACHE = json.load(f)
    return _CALENDAR_CACHE


def get_sowing_and_harvest_guidance(
    crop_name: str,
    state: str,
    season: str,
    duration_days: int | None,
    duration_source: str | None,
    live_weather: dict | None,
) -> dict:
    """
    Match verified crop calendar sowing window by (crop, state, season).
    If unavailable, returns 'Sowing Guidance Not Available'.
    Never invents sowing dates or harvest dates without verified duration.
    """
    retrieved_at = datetime.now().strftime("%Y-%m-%d %H:%M IST")
    try:
        cal = _load_crop_calendar()
        meta = cal.get("_meta") or {}
        entries = cal.get("entries") or []

        match = None
        for e in entries:
            if (
                e.get("crop", "").lower() == crop_name.lower()
                and e.get("season", "").lower() == season.lower()
                and state in (e.get("states") or [])
            ):
                match = e
                break

        if not match:
            return {
                "available": False,
                "label": "Sowing Guidance Not Available",
                "reason": f"No verified crop-calendar entry for {crop_name} ({season}) in {state}.",
                "last_updated": retrieved_at,
            }

        today = date.today()
        s_mm, s_dd = map(int, match["sowing_start_mmdd"].split("-"))
        e_mm, e_dd = map(int, match["sowing_end_mmdd"].split("-"))

        # Find current or next upcoming sowing window
        yr = today.year
        sow_start = date(yr, s_mm, s_dd)
        sow_end = date(yr, e_mm, e_dd)
        if sow_end < sow_start:
            sow_end = date(yr + 1, e_mm, e_dd)
        if sow_end < today:
            sow_start = date(yr + 1, s_mm, s_dd)
            sow_end = date(yr + 1 if e_mm >= s_mm else yr + 2, e_mm, e_dd)

        # Weather/climate condition label for the suggested sowing window
        horizon_end = None
        if live_weather and live_weather.get("available"):
            horizon_end = date.fromisoformat(live_weather.get("forecast_horizon_end_iso", live_weather["forecast_horizon_end"]))

        if horizon_end and sow_start <= horizon_end:
            weather_cond = f"Live 7-day Open-Meteo forecast covers start of window ({fmt_dmy(sow_start)})."
        else:
            weather_cond = "Historical / Seasonal Crop-Calendar Guidance"

        # Estimated harvest window only if duration_days is verified
        if duration_days and duration_days > 0:
            harv_start = sow_start + timedelta(days=duration_days)
            harv_end = sow_end + timedelta(days=duration_days)
            harvest_window_str = f"{fmt_dmy(harv_start)} to {fmt_dmy(harv_end)} (Estimate)"
        else:
            harvest_window_str = None

        return {
            "available": True,
            "crop": crop_name,
            "state": state,
            "season": season,
            "suggested_sowing_window": f"{fmt_dmy(sow_start)} to {fmt_dmy(sow_end)}",
            "sowing_start": fmt_dmy(sow_start),
            "sowing_end": fmt_dmy(sow_end),
            "estimated_harvest_window": harvest_window_str,
            "crop_duration_days": duration_days,
            "duration_source": duration_source or "Not Available",
            "guidance_note": match.get("guidance_note", ""),
            "weather_condition": weather_cond,
            "data_source": match.get("source", meta.get("source")),
            "source_date": match.get("source_date", meta.get("source_date")),
            "data_version": meta.get("data_version", "2024.1"),
            "last_updated": datetime.now().strftime("%d/%m/%Y %H:%M IST"),
        }
    except Exception as exc:
        logger.warning("Crop calendar lookup failed: %s", type(exc).__name__)
        return {
            "available": False,
            "label": "Sowing Guidance Not Available",
            "reason": "Verified crop-calendar dataset unavailable.",
            "last_updated": retrieved_at,
        }
