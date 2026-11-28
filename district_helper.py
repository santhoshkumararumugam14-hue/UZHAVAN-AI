"""
Uzhavan AI — Tamil Nadu 38-District Helper (district_helper.py)
Read-only helper with safe caching and explicit alias mapping.
Never falls back to another district if a district name is invalid.
"""

import os
import json

BASE_DIR = os.path.dirname(__file__)
DISTRICTS_PATH = os.path.join(BASE_DIR, "tamilnadu_districts.json")
SOURCES_PATH = os.path.join(BASE_DIR, "tamilnadu_district_sources.json")

_CACHE_DISTRICTS: dict | None = None
_CACHE_SOURCES: dict | None = None


def _load_districts() -> dict:
    global _CACHE_DISTRICTS
    if _CACHE_DISTRICTS is None:
        with open(DISTRICTS_PATH, encoding="utf-8") as f:
            _CACHE_DISTRICTS = json.load(f)
    return _CACHE_DISTRICTS


def _load_sources() -> dict:
    global _CACHE_SOURCES
    if _CACHE_SOURCES is None:
        if os.path.exists(SOURCES_PATH):
            with open(SOURCES_PATH, encoding="utf-8") as f:
                _CACHE_SOURCES = json.load(f)
        else:
            _CACHE_SOURCES = {}
    return _CACHE_SOURCES


def _resolve_key(district_name: str) -> str | None:
    if not district_name or not isinstance(district_name, str):
        return None
    data = _load_districts()
    cleaned = district_name.strip()
    if cleaned in data:
        return cleaned
    ci_map = {k.lower(): k for k in data.keys()}
    if cleaned.lower() in ci_map:
        return ci_map[cleaned.lower()]
    aliases = (_load_sources().get("_meta") or {}).get("aliases") or {}
    alias_target = aliases.get(cleaned.lower())
    if alias_target and alias_target in data:
        return alias_target
    return None


def get_district_info(district_name: str) -> dict | None:
    """Return the full 6-field verified district record, or None if invalid."""
    key = _resolve_key(district_name)
    if not key:
        return None
    return dict(_load_districts()[key])


def get_all_districts() -> list[str]:
    """Return all 38 Tamil Nadu district names sorted alphabetically."""
    return sorted(_load_districts().keys())


def get_mandi_for_district(district_name: str) -> str | None:
    """Return the verified main mandi for the district, or None if invalid."""
    info = get_district_info(district_name)
    return info.get("main_mandi") if info else None


def get_soils_for_district(district_name: str) -> list[str]:
    """Return the verified soil list for the district, or [] if invalid."""
    info = get_district_info(district_name)
    return list(info.get("main_soils", [])) if info else []


def get_sources_metadata() -> dict:
    """Return official source attribution metadata."""
    return _load_sources().get("_meta", {})
