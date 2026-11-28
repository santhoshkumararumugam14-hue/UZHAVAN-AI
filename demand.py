"""
Uzhavan AI — Step 2 Secondary Layer: Festival + Market Demand (demand.py)
Applies ONLY to the Top 5 Primary crops without altering Primary logic.
Final Score = (Primary Score * 0.8) + (Demand Score * 0.2)
"""

import os
import json
from datetime import datetime, date, timedelta

FESTIVALS_PATH = os.path.join(os.path.dirname(__file__), "festivals.json")
YEAR_ROUND_CROPS = {"paddy", "paddy samba", "paddy kuruvai", "groundnut", "groundnut kharif", "groundnut rabi", "sunflower"}


def _load_festivals() -> list[dict]:
    with open(FESTIVALS_PATH, encoding="utf-8") as f:
        return json.load(f).get("festivals", [])


def _parse_dmy(dmy_str: str) -> date:
    return datetime.strptime(dmy_str, "%d/%m/%Y").date()


def _crop_matches_festival(crop_name: str, high_demand_list: list[str]) -> bool:
    c_low = crop_name.lower()
    for item in high_demand_list:
        i_low = item.lower()
        if c_low == i_low or c_low.startswith(i_low) or i_low.startswith(c_low.split()[0]):
            return True
    return False


def apply_festival_demand(top_primary_crops: list[dict]) -> list[dict]:
    """
    Evaluate Secondary Festival & Market Demand on Top 5 Primary crops.
    - Overlaps Festival Date +/- 15 days & in high_demand_crops -> Demand 10/10
    - 16-30 days before Festival & in high_demand_crops -> Demand 7/10
    - Year-round high market demand (Paddy, Groundnut, Sunflower) -> Demand 6/10
    - Else -> Demand 4/10
    Final Score = (Primary Score * 0.8) + (Demand Score * 0.2)
    """
    festivals = _load_festivals()
    enriched = []

    for crop in top_primary_crops:
        primary_score = crop["primary_score"]
        harv_start = _parse_dmy(crop["harvest_date"])
        harv_end = _parse_dmy(crop["harvest_end"])

        best_demand = None

        for fest in festivals:
            if not _crop_matches_festival(crop["crop_name"], fest.get("high_demand_crops", [])):
                continue

            fest_dt = date.fromisoformat(fest["date"])
            fest_name = fest["festival_name"]

            # 1. Harvest Window overlaps Festival Date +/- 15 days
            win_lo = fest_dt - timedelta(days=15)
            win_hi = fest_dt + timedelta(days=15)
            if harv_start <= win_hi and harv_end >= win_lo:
                cand = {
                    "demand_score": 10,
                    "festival_label": fest_name,
                    "demand_badge": f"🔥 High Festival Demand - {fest_name}",
                    "demand_message": f"Harvest near {fest_name} - Price may rise 10-20%",
                }
                if not best_demand or cand["demand_score"] > best_demand["demand_score"]:
                    best_demand = cand
                continue

            # 2. Harvest Window is 16-30 days before Festival
            pre_lo = fest_dt - timedelta(days=30)
            pre_hi = fest_dt - timedelta(days=16)
            if harv_start <= pre_hi and harv_end >= pre_lo:
                cand = {
                    "demand_score": 7,
                    "festival_label": fest_name,
                    "demand_badge": f"📈 Festival Season Demand - {fest_name}",
                    "demand_message": f"Harvest 16-30 days before {fest_name} - Seasonal demand buildup",
                }
                if not best_demand or cand["demand_score"] > best_demand["demand_score"]:
                    best_demand = cand

        # 3. Year-round high market demand fallback
        if not best_demand:
            c_low = crop["crop_name"].lower()
            if c_low in YEAR_ROUND_CROPS or any(y in c_low for y in ("paddy", "groundnut", "sunflower")):
                best_demand = {
                    "demand_score": 6,
                    "festival_label": "Regular Demand (Year-Round)",
                    "demand_badge": "📊 Year-Round Market Demand",
                    "demand_message": "Steady year-round mandi demand",
                }
            else:
                best_demand = {
                    "demand_score": 4,
                    "festival_label": "Regular Demand",
                    "demand_badge": "🌾 Regular Demand",
                    "demand_message": "Standard seasonal market demand",
                }

        demand_score = best_demand["demand_score"]
        final_score = round((primary_score * 0.8) + (demand_score * 0.2), 2)

        updated = dict(crop)
        updated.update({
            "demand_score": demand_score,
            "festival_label": best_demand["festival_label"],
            "demand_badge": best_demand["demand_badge"],
            "demand_message": best_demand["demand_message"],
            "final_score": final_score,
        })
        updated["score_breakdown"] = crop["score_breakdown"] + [
            {
                "component": "Secondary: Festival / Market Demand (20% weight)",
                "value": f"{demand_score}/10",
                "source": f"{best_demand['demand_badge']} — {best_demand['demand_message']}",
            },
            {
                "component": "Final Combined Score",
                "value": f"{final_score}/10",
                "source": f"0.8 * Primary ({primary_score}) + 0.2 * Demand ({demand_score})",
            },
        ]
        enriched.append(updated)

    enriched.sort(key=lambda x: (x["final_score"], x["primary_score"]), reverse=True)
    return enriched
