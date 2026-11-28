import os
import io
import csv
import json
import secrets
from functools import wraps
from datetime import date, datetime, timedelta
from flask import (
    Flask,
    render_template,
    request,
    jsonify,
    send_from_directory,
    send_file,
    session,
    redirect,
    url_for,
    abort,
)
from fpdf import FPDF

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

from intelligence_service import (
    get_district_coordinates,
    get_live_weather,
    get_mandi_intelligence,
)
from recommend import recommend_crops
from chatbot import handle_chat_message, check_chat_rate_limit, MAX_MSG_LEN
from mandi_live import get_all_prices, refresh_prices
from district_helper import get_district_info, get_all_districts, get_sources_metadata
from weather_live import get_weather
from price_history import get_price_trend, list_tracked_options
from phase_b import (
    init_phase_b_tables,
    get_logged_in_farm_profile,
    auto_create_diary,
    get_diary,
    toggle_diary_task,
    add_diary_task,
    analyze_leaf_photo,
    symptom_checker,
    calculate_fertilizer,
    check_and_save_price_alert,
    get_recent_price_alerts,
)
from auth_db import (
    init_db,
    validate_indian_mobile,
    validate_password_strength,
    is_rate_limited,
    record_failed_attempt,
    clear_failed_attempts,
    create_farmer,
    authenticate_farmer,
    get_farmer_by_id,
    save_farmer_history,
    get_farmer_history,
)

def _get_stable_secret_key() -> str:
    env_key = os.getenv("FLASK_SECRET_KEY", "").strip()
    if env_key:
        return env_key
    if os.getenv("VERCEL"):
        raise RuntimeError(
            "CRITICAL SERVER CONFIG ERROR: FLASK_SECRET_KEY is missing in Vercel environment variables."
        )
    key_file = os.path.join(os.path.dirname(__file__), ".flask_secret")
    if os.path.exists(key_file):
        saved = open(key_file, encoding="utf-8").read().strip()
        if saved:
            return saved
    new_key = secrets.token_hex(32)
    with open(key_file, "w", encoding="utf-8") as f:
        f.write(new_key)
    return new_key


app = Flask(__name__)
app.secret_key = _get_stable_secret_key()
_is_https = bool(os.getenv("VERCEL") or os.getenv("SESSION_COOKIE_SECURE", "").lower() == "true")
app.config.update(
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
    SESSION_COOKIE_SECURE=_is_https,
    PERMANENT_SESSION_LIFETIME=timedelta(days=7),
    TEMPLATES_AUTO_RELOAD=True,
)
init_db()
init_phase_b_tables()

# CORS configuration for separated Vercel frontend + local development
_ALLOWED_ORIGINS = {
    o.strip().rstrip("/")
    for o in os.getenv("FRONTEND_ORIGIN", "").split(",")
    if o.strip()
} | {"http://localhost:3000", "http://127.0.0.1:5000", "http://localhost:5000"}

try:
    from flask_cors import CORS
    CORS(
        app,
        origins=list(_ALLOWED_ORIGINS) + [r"https://.*\.vercel\.app"],
        supports_credentials=True,
    )
except ImportError:
    pass


@app.after_request
def add_cors_and_cache_headers(response):
    origin = (request.headers.get("Origin") or "").rstrip("/")
    if origin and (origin in _ALLOWED_ORIGINS or origin.endswith(".vercel.app")):
        response.headers["Access-Control-Allow-Origin"] = origin
        response.headers["Access-Control-Allow-Credentials"] = "true"
        response.headers["Access-Control-Allow-Headers"] = "Content-Type, X-CSRF-Token"
        response.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    if (
        request.path in ("/", "/login", "/signup", "/profile", "/logout", "/predict")
        or request.path.startswith("/api/")
    ):
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, private, max-age=0"
        response.headers["Pragma"] = "no-cache"
        response.headers["Expires"] = "0"
    return response


@app.route("/health", methods=["GET"])
def health_check():
    """Hosting health check endpoint for Render / Vercel."""
    return jsonify({"status": "ok"}), 200


# ---------------------------------------------------------------------------
# CSRF & Auth Helpers
# ---------------------------------------------------------------------------
def get_csrf_token() -> str:
    if "_csrf_token" not in session:
        session["_csrf_token"] = secrets.token_hex(32)
    return session["_csrf_token"]


def verify_csrf():
    token = session.get("_csrf_token")
    form_token = request.form.get("csrf_token")
    if not token or not form_token or not secrets.compare_digest(token, form_token):
        abort(400, description="Invalid CSRF token.")


@app.context_processor
def inject_auth_and_csrf():
    farmer = None
    fid = session.get("user_id") or session.get("farmer_id")
    if fid:
        farmer = get_farmer_by_id(fid)
        if not farmer:
            session.pop("farmer_id", None)
            session.pop("user_id", None)
            session.pop("farmer_name", None)
            session.pop("authenticated", None)
    return {"csrf_token": get_csrf_token, "current_farmer": farmer}


@app.route("/api/auth/me", methods=["GET"])
def api_auth_me():
    """Single source of truth for frontend authentication state (no sensitive fields)."""
    fid = session.get("user_id") or session.get("farmer_id")
    farmer = get_farmer_by_id(fid) if fid else None
    if not farmer:
        return jsonify({"authenticated": False}), 200
    profile = get_logged_in_farm_profile(farmer)
    return jsonify({
        "authenticated": True,
        "user_id": farmer["id"],
        "farmer_name": farmer["full_name"],
        "preferred_language": farmer.get("preferred_language", "தமிழ்"),
        "farm_profile_available": bool(profile.get("farm_profile_available")),
    }), 200


def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if not session.get("farmer_id"):
            return redirect(url_for("login", next=request.path))
        return fn(*args, **kwargs)
    return wrapper


# ---------------------------------------------------------------------------
# Data loaders
# ---------------------------------------------------------------------------
def load_crop_data():
    """Load crop_data.csv into a list of dicts with verified provenance fields."""
    path = os.path.join(os.path.dirname(__file__), "crop_data.csv")
    crops = []
    with open(path, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            row["cost_per_acre_inr"] = float(row["cost_per_acre_inr"]) if row.get("cost_per_acre_inr") else None
            row["yield_per_acre_kg"] = float(row["yield_per_acre_kg"]) if row.get("yield_per_acre_kg") else None
            row["base_price_per_kg_inr"] = float(row["base_price_per_kg_inr"]) if row.get("base_price_per_kg_inr") else None
            row["duration_days"] = int(row["duration_days"]) if row.get("duration_days") else None
            crops.append(row)
    return crops


def load_districts():
    """Load districts.json."""
    path = os.path.join(os.path.dirname(__file__), "districts.json")
    with open(path, encoding="utf-8") as f:
        return json.load(f)


CROP_DATA = load_crop_data()
DISTRICTS = load_districts()


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------
@app.route("/")
def home():
    farmer_history = []
    if session.get("farmer_id"):
        farmer_history = get_farmer_history(session["farmer_id"])
    return render_template("index.html", today_iso=date.today().isoformat(), farmer_history=farmer_history)


@app.route("/predict", methods=["POST"])
def predict():
    verify_csrf()
    try:
        farmer_name = request.form.get("farmerName", "").strip()
        state = request.form.get("state", "").strip()
        district = request.form.get("district", "").strip()
        soil = request.form.get("soilType", "").strip()
        water = request.form.get("waterLevel", "").strip()
        season = request.form.get("season", "").strip()
        sowing_str = request.form.get("sowingDate", "").strip() or date.today().isoformat()
        budget_str = request.form.get("budget", "0")
        acreage_str = request.form.get("landSize", "1")
        prev_crop = request.form.get("previousCrop", "").strip()

        if not all([farmer_name, state, district, soil, water, season]):
            return render_template(
                "error.html",
                error_title="Missing Fields",
                error_message="Please fill in all required fields including District.",
            ), 400

        try:
            sowing_dt = date.fromisoformat(sowing_str)
        except ValueError:
            return render_template(
                "error.html",
                error_title="Invalid Sowing Date",
                error_message="Please enter a valid sowing date (YYYY-MM-DD).",
            ), 400

        budget = float(budget_str)
        acreage = float(acreage_str)
        if acreage <= 0 or budget < 1000:
            return render_template(
                "error.html",
                error_title="Invalid Input",
                error_message="Land size must be greater than 0 and budget at least ₹1,000.",
            ), 400

        results, geo, live_weather, weather_action, active_season = recommend_crops(
            state, district, soil, water, season, budget, acreage, sowing_dt
        )

        # Persist history for logged-in farmer only
        sowing_dmy = sowing_dt.strftime("%d/%m/%Y")
        farmer = get_farmer_by_id(session["farmer_id"]) if session.get("farmer_id") else None
        phone_key = farmer["mobile"] if farmer else "guest"
        if farmer:
            top_crop_name = results[0]["crop_name"] if results else None
            save_farmer_history(
                session["farmer_id"],
                farmer_name,
                state,
                district,
                soil,
                water,
                active_season,
                sowing_dmy,
                budget,
                acreage,
                top_crop_name,
            )
        if results:
            top_c = results[0]
            auto_create_diary(
                phone_key,
                top_c["crop_name"],
                district,
                top_c["sowing_date"],
                top_c["harvest_date"],
                top_c["duration_days"],
                top_c["estimated_profit"],
            )
            check_and_save_price_alert(phone_key, top_c["crop_name"], district)

        # Store full read-only Primary+Secondary output in session for Grounded Chatbot
        session["last_report_full"] = {
            "farmer_name": farmer_name,
            "state": state,
            "district": district,
            "soil": soil,
            "water": water,
            "season": active_season,
            "sowing_date": sowing_dmy,
            "budget": budget,
            "acreage": acreage,
            "previous_crop": prev_crop,
            "weather_action": weather_action,
            "results": results,
        }

        # Store compact report summary in session for PDF download
        session["last_report"] = {
            "farmer_name": farmer_name,
            "state": state,
            "district": district,
            "soil": soil,
            "water": water,
            "season": active_season,
            "sowing_date": sowing_dmy,
            "budget": budget,
            "acreage": acreage,
            "weather_summary": (
                f"{weather_action['temp_c']} C, Humidity {weather_action['humidity_pct']}%, "
                f"7-Day Rain {weather_action['rain_7d_mm']} mm (Open-Meteo)"
                if weather_action.get("available")
                else "Weather data unavailable"
            ),
            "weather_advisory": weather_action.get("advice", ""),
            "crops": [
                {
                    "crop_name": c["crop_name"],
                    "score": c["final_score"],
                    "duration_days": c["duration_days"],
                    "sowing_date": c["sowing_date"],
                    "harvest_date": c["harvest_date"],
                    "sowing_window": c["sowing_window"],
                    "harvest_window": c["harvest_window"],
                    "base_price": c["price_per_kg"],
                    "total_cost": c["total_cost"],
                    "gross_revenue": c["gross_revenue"],
                    "estimated_profit": c["estimated_profit"],
                    "price_source": f"{c['price_label']} - {c['price_source']}",
                    "weather_label": f"{c['climate_risk']} | {c['weather_outlook'].get('label', '')}",
                }
                for c in results
            ],
        }

        phase_a_weather = get_weather(district, state)
        any_live_mandi = any(c.get("price_source_code") == "live" for c in results)
        show_fallback_banner = (not phase_a_weather.get("available")) or (not any_live_mandi)

        return render_template(
            "result.html",
            farmer_name=farmer_name,
            state=state,
            district=district,
            soil=soil,
            water=water,
            season=active_season,
            sowing_date=sowing_dmy,
            budget=budget,
            acreage=acreage,
            prev_crop=prev_crop,
            results=results,
            has_results=len(results) > 0,
            geo=geo,
            live_weather=live_weather,
            weather_action=weather_action,
            phase_a_weather=phase_a_weather,
            show_fallback_banner=show_fallback_banner,
        )

    except Exception as exc:
        app.logger.error(f"Prediction error: {exc}")
        return render_template(
            "error.html",
            error_title="Processing Error",
            error_message="Something went wrong while processing your request. Please try again.",
        ), 500


@app.route("/download-pdf", methods=["POST"])
def download_pdf():
    verify_csrf()
    report = session.get("last_report")
    if not report:
        return redirect(url_for("home"))

    def safe_txt(s):
        return str(s or "").replace("₹", "Rs.").encode("latin-1", "replace").decode("latin-1")

    pdf = FPDF()
    pdf.set_auto_page_break(auto=True, margin=15)
    pdf.add_page()

    # Attractive Deep Green Header Banner
    pdf.set_fill_color(26, 122, 46)
    pdf.rect(0, 0, 210, 32, "F")
    pdf.set_text_color(255, 255, 255)
    pdf.set_font("Helvetica", "B", 20)
    pdf.set_xy(12, 8)
    pdf.cell(0, 8, "KisanMitra AI - Crop & Harvest Plan", ln=True)
    pdf.set_font("Helvetica", "", 10)
    pdf.set_x(12)
    pdf.cell(0, 6, safe_txt(f"Smart Farming for Every Farmer in India  |  Generated: {datetime.now().strftime('%d/%m/%Y %H:%M IST')}"), ln=True)

    pdf.ln(10)
    # Farm Profile Summary Box
    pdf.set_fill_color(232, 245, 233)
    pdf.set_draw_color(26, 122, 46)
    pdf.set_text_color(15, 61, 26)
    pdf.set_font("Helvetica", "B", 12)
    pdf.cell(0, 8, "  Farm Profile", border=1, ln=True, fill=True)
    pdf.set_text_color(26, 26, 26)
    pdf.set_font("Helvetica", "", 10)
    profile_lines = [
        f"Farmer: {report['farmer_name']}   |   Location: {report['district']}, {report['state']}",
        f"Soil Type: {report['soil']}   |   Water: {report['water']}   |   Season: {report['season']}",
        f"Land Size: {report['acreage']} Acres   |   Sowing Date: {report['sowing_date']}   |   Budget: Rs.{report['budget']:,.0f}",
        f"Weather: {report['weather_summary']}",
    ]
    if report.get("weather_advisory"):
        profile_lines.append(f"Advisory: {report['weather_advisory']}")
    for line in profile_lines:
        pdf.cell(0, 7, "  " + safe_txt(line), border="LR", ln=True)
    pdf.cell(0, 1, "", border="T", ln=True)
    pdf.ln(5)

    # Recommended Crops Section
    pdf.set_font("Helvetica", "B", 13)
    pdf.set_text_color(15, 61, 26)
    pdf.cell(0, 8, "Recommended Crops & Harvest Schedule", ln=True)
    pdf.ln(2)

    for idx, c in enumerate(report.get("crops", []), start=1):
        pdf.set_fill_color(255, 249, 230) if idx == 1 else pdf.set_fill_color(245, 245, 245)
        pdf.set_draw_color(200, 200, 200)
        pdf.set_text_color(15, 61, 26)
        pdf.set_font("Helvetica", "B", 12)
        badge = " [#1 Best Match]" if idx == 1 else ""
        pdf.cell(0, 8, safe_txt(f"  {idx}. {c['crop_name']}{badge}  (Score: {c['score']})"), border=1, ln=True, fill=True)

        pdf.set_text_color(26, 26, 26)
        pdf.set_font("Helvetica", "", 10)
        rows = [
            f"Sowing Date: {c['sowing_date']}   |   Duration: {c['duration_days']} days   |   Est. Harvest Date: {c['harvest_date']}",
            f"Recommended Sowing Window: {c['sowing_window']}   |   Est. Harvest Window: {c['harvest_window']}",
            f"Base Price: Rs.{c['base_price']}/kg   |   Est. Cost: Rs.{c['total_cost']:,}   |   Est. Net Profit: Rs.{c['estimated_profit']:,}",
            f"Outlook: {c['weather_label']}   |   Source: {c['price_source']}",
        ]
        for r in rows:
            pdf.cell(0, 6.5, "  " + safe_txt(r), border="LR", ln=True)
        pdf.cell(0, 1, "", border="T", ln=True)
        pdf.ln(4)

    pdf.ln(4)
    pdf.set_font("Helvetica", "I", 9)
    pdf.set_text_color(100, 100, 100)
    pdf.multi_cell(0, 5, safe_txt("Disclaimer: Profit estimates use verified CACP MSP / historical reference prices and ICAR crop calendars. Actual market prices and yields may vary. © 2026 KisanMitra AI"))

    pdf_bytes = bytes(pdf.output())
    return send_file(
        io.BytesIO(pdf_bytes),
        mimetype="application/pdf",
        as_attachment=True,
        download_name=f"Uzhavan_AI_Crop_Plan_{report['district']}.pdf",
    )


@app.route("/api/weather")
def api_weather():
    """Live district weather endpoint using districts_latlon.json and Open-Meteo 7-day API."""
    state = request.args.get("state", "").strip()
    district = request.args.get("district", "").strip()
    if not state or not district:
        return jsonify({
            "available": False,
            "error": "District coordinates not available",
            "reason": "Both state and district query parameters are required.",
        }), 400

    geo = get_district_coordinates(state, district)
    if not geo.get("available"):
        return jsonify(geo), 404

    weather = get_live_weather(
        geo["lat"],
        geo["lon"],
        geo["label"],
        state=geo["state"],
        district=geo["district"],
    )
    if not weather.get("available"):
        return jsonify(weather), 502

    return jsonify(weather), 200


@app.route("/api/chat", methods=["POST"])
def api_chat():
    """Grounded multilingual farm chatbot endpoint (reads session Primary+Secondary outputs only)."""
    token = session.get("_csrf_token")
    header_token = request.headers.get("X-CSRF-Token", "")
    if not token or not header_token or not secrets.compare_digest(token, header_token):
        return jsonify({"error": "Invalid session token. Please refresh the page."}), 400

    rate_key = f"{request.remote_addr}:{session.get('farmer_id', 'anon')}"
    if check_chat_rate_limit(rate_key):
        return jsonify({"error": "Too many messages. Please wait a minute before asking again."}), 429

    payload = request.get_json(silent=True) or {}
    msg = (payload.get("message") or "").strip()
    if not msg:
        return jsonify({"error": "Please enter a question."}), 400
    if len(msg) > MAX_MSG_LEN:
        return jsonify({"error": f"Message too long (max {MAX_MSG_LEN} characters)."}), 400

    app_lang = (payload.get("app_lang") or "English").strip()
    report_full = session.get("last_report_full")
    last_crop = session.get("chat_last_crop")

    resp = handle_chat_message(msg, app_lang, report_full, last_crop)
    if resp.get("active_crop"):
        session["chat_last_crop"] = resp["active_crop"]

    return jsonify(resp), 200


@app.route("/api/district-info")
def api_district_info():
    """Return verified Tamil Nadu district profile for auto-fill & District Card."""
    district = request.args.get("district", "").strip()
    info = get_district_info(district)
    if not info:
        return jsonify({"available": False, "error": "District data not available"}), 404
    return jsonify({"available": True, **info}), 200


@app.route("/api/tn-districts")
def api_tn_districts():
    """Return all 38 Tamil Nadu districts alphabetically + official sources."""
    names = get_all_districts()
    items = [get_district_info(n) for n in names]
    return jsonify({"count": len(items), "districts": items, "sources": get_sources_metadata()}), 200


@app.route("/api/all-districts")
def api_all_districts():
    """Return all districts across all states in districts.json, enriched with verified TN profiles."""
    state_filter = request.args.get("state", "").strip()
    items = []
    states_meta = []
    for state_name, dist_list in DISTRICTS.items():
        if state_name.startswith("_") or not isinstance(dist_list, list):
            continue
        states_meta.append({"state": state_name, "count": len(dist_list)})
        if state_filter and state_filter.lower() != "all" and state_filter.lower() != state_name.lower():
            continue
        for dist_name in sorted(dist_list):
            if state_name == "Tamil Nadu":
                info = get_district_info(dist_name)
                if info:
                    items.append({"state": state_name, **info, "verified_profile": True})
                    continue
            items.append({
                "state": state_name,
                "district": dist_name,
                "main_soils": [],
                "main_mandi": None,
                "avg_rainfall_mm": None,
                "water_level": None,
                "popular_crops": [],
                "verified_profile": False,
            })
    return jsonify({
        "count": len(items),
        "states": states_meta,
        "districts": items,
        "sources": get_sources_metadata(),
    }), 200


@app.route("/api/mandi/prices", methods=["GET"])
def api_mandi_prices():
    mandi = request.args.get("mandi", "Chengalpattu").strip()
    return jsonify(get_all_prices(mandi)), 200


@app.route("/api/weather-live", methods=["GET"])
def api_weather_live():
    """Phase A1: Live 7-day weather + rain % + sowing delay alert."""
    district = request.args.get("district", "").strip()
    state = request.args.get("state", "Tamil Nadu").strip() or "Tamil Nadu"
    if not district:
        return jsonify({"available": False, "error": "Live Data Not Available - Weather Unavailable"}), 400
    data = get_weather(district, state)
    return jsonify(data), (200 if data.get("available") else 502)


@app.route("/api/price-history", methods=["GET"])
def api_price_history():
    """Phase A2: 30-day mandi price history + 7-day moving average forecast."""
    crop = request.args.get("crop", "Black Gram").strip()
    mandi = request.args.get("mandi", "Chengalpattu").strip()
    trend = get_price_trend(crop, mandi, days=30)
    opts = list_tracked_options()
    return jsonify({**trend, "options": opts}), 200


# ====================== PHASE B: DIARY, DISEASE DOCTOR, FERTILIZER, PRICE ALERT ======================
def _require_authenticated_farmer():
    fid = session.get("user_id") or session.get("farmer_id")
    farmer = get_farmer_by_id(fid) if fid else None
    if not farmer:
        return None, None, None
    profile = get_logged_in_farm_profile(farmer)
    return farmer, profile["phone"], profile


def _safe_profile_payload(profile: dict) -> dict:
    return {k: v for k, v in profile.items() if k != "phone"}


@app.route("/api/farm-profile", methods=["GET"])
def api_farm_profile():
    farmer, phone, profile = _require_authenticated_farmer()
    if not farmer:
        return jsonify({"authenticated": False, "error": "Authentication required"}), 401
    alerts = get_recent_price_alerts(phone)
    return jsonify({"authenticated": True, "profile": _safe_profile_payload(profile), "alerts": alerts}), 200


@app.route("/api/diary", methods=["GET"])
def api_diary():
    farmer, phone, profile = _require_authenticated_farmer()
    if not farmer:
        return jsonify({"authenticated": False, "error": "Authentication required"}), 401
    return jsonify({"diary": get_diary(phone), "profile": _safe_profile_payload(profile)}), 200


@app.route("/api/diary/toggle", methods=["POST"])
def api_diary_toggle():
    farmer, phone, _ = _require_authenticated_farmer()
    if not farmer:
        return jsonify({"authenticated": False, "error": "Authentication required"}), 401
    payload = request.get_json(silent=True) or {}
    task_id = payload.get("task_id")
    done = bool(payload.get("done"))
    if task_id is None:
        return jsonify({"error": "task_id required"}), 400
    return jsonify({"diary": toggle_diary_task(int(task_id), done, phone)}), 200


@app.route("/api/diary/add", methods=["POST"])
def api_diary_add():
    farmer, phone, profile = _require_authenticated_farmer()
    if not farmer:
        return jsonify({"authenticated": False, "error": "Authentication required"}), 401
    payload = request.get_json(silent=True) or {}
    crop_name = (payload.get("crop_name") or profile["crop"]).strip()
    title = (payload.get("title") or "").strip()
    day_num = int(payload.get("day_num") or 30)
    if not title:
        return jsonify({"error": "Task title required"}), 400
    return jsonify({"diary": add_diary_task(phone, crop_name, profile.get("district") or "Chengalpattu", title, day_num)}), 200


@app.route("/api/disease-doctor/analyze", methods=["POST"])
def api_disease_doctor_analyze():
    fid = session.get("user_id") or session.get("farmer_id")
    farmer = get_farmer_by_id(fid) if fid else None
    profile = get_logged_in_farm_profile(farmer)
    photo = request.files.get("photo")
    if not photo:
        return jsonify({"available": False, "error": "Live Data Not Available - Try Symptom Checker"}), 400
    img_bytes = photo.read()
    res = analyze_leaf_photo(img_bytes, photo.mimetype or "image/jpeg", profile.get("district") or "Chengalpattu")
    return jsonify(res), 200


@app.route("/api/disease-doctor/symptoms", methods=["POST"])
def api_disease_doctor_symptoms():
    fid = session.get("user_id") or session.get("farmer_id")
    farmer = get_farmer_by_id(fid) if fid else None
    profile = get_logged_in_farm_profile(farmer)
    payload = request.get_json(silent=True) or {}
    yellow_leaf = bool(payload.get("yellow_leaf"))
    spots = bool(payload.get("spots"))
    crop_hint = (payload.get("crop_hint") or "").strip()
    return jsonify(symptom_checker(yellow_leaf, spots, crop_hint, profile.get("district") or "Chengalpattu")), 200


@app.route("/api/fertilizer", methods=["GET"])
def api_fertilizer():
    fid = session.get("user_id") or session.get("farmer_id")
    farmer = get_farmer_by_id(fid) if fid else None
    profile = get_logged_in_farm_profile(farmer)
    crop = (request.args.get("crop") or profile.get("crop") or "Black Gram").strip()
    acres_str = request.args.get("acres")
    acres = float(acres_str) if acres_str else float(profile.get("land_acre") or 2.5)
    district = (request.args.get("district") or profile.get("district") or "Chengalpattu").strip()
    return jsonify(calculate_fertilizer(crop, acres, district)), 200


@app.route("/api/price-alerts", methods=["GET", "POST"])
def api_price_alerts():
    farmer, phone, profile = _require_authenticated_farmer()
    if not farmer:
        return jsonify({"authenticated": False, "error": "Authentication required"}), 401
    crop = (request.args.get("crop") or profile.get("crop") or "Black Gram").strip()
    district = (request.args.get("district") or profile.get("district") or "Chengalpattu").strip()
    override_str = request.args.get("override_price")
    override_val = float(override_str) if override_str else None
    check_res = check_and_save_price_alert(phone, crop, district, override_price=override_val)
    alerts = get_recent_price_alerts(phone)
    return jsonify({"check": check_res, "alerts": alerts}), 200


@app.route("/api/mandi/refresh", methods=["POST"])
def api_mandi_refresh():
    token = session.get("_csrf_token")
    header_token = request.headers.get("X-CSRF-Token", "")
    if token and header_token and not secrets.compare_digest(token, header_token):
        return jsonify({"error": "Invalid CSRF token"}), 400
    mandi = (request.get_json(silent=True) or {}).get("mandi", "Chengalpattu")
    res = refresh_prices()
    all_p = get_all_prices(mandi)
    return jsonify({"refresh": res, **all_p}), 200


@app.route("/api/mandi")
def api_mandi():
    """Live official Agmarknet mandi check (never exposes env/key details to farmers)."""
    state = request.args.get("state", "Tamil Nadu").strip()
    district = request.args.get("district", "").strip()
    crop = request.args.get("crop", "Paddy").strip()
    data = get_mandi_intelligence(crop, state, district)
    status = 200 if data.get("available") else 503
    return jsonify(data), status


@app.route("/login", methods=["GET", "POST"])
def login():
    if session.get("farmer_id"):
        return redirect(url_for("profile"))
    error = None
    if request.method == "POST":
        verify_csrf()
        mobile = request.form.get("mobile", "").strip()
        password = request.form.get("password", "")
        rate_key = f"{request.remote_addr}:{mobile}"

        if is_rate_limited(rate_key):
            error = "Too many failed login attempts. Please wait 5 minutes before trying again."
        elif not validate_indian_mobile(mobile):
            error = "Please enter a valid 10-digit Indian mobile number."
        elif not password:
            error = "Please enter your password."
        else:
            farmer = authenticate_farmer(mobile, password)
            if farmer:
                clear_failed_attempts(rate_key)
                session.clear()
                session.permanent = True
                session["farmer_id"] = farmer["id"]
                session["user_id"] = farmer["id"]
                session["farmer_name"] = farmer["full_name"]
                session["authenticated"] = True
                next_url = request.args.get("next", "")
                if not next_url.startswith("/") or next_url.startswith("//"):
                    next_url = url_for("home")
                return redirect(next_url)
            record_failed_attempt(rate_key)
            error = "Invalid mobile number or password."
    return render_template("login.html", error=error)


@app.route("/signup", methods=["GET", "POST"])
def signup():
    if session.get("farmer_id"):
        return redirect(url_for("profile"))
    error = None
    if request.method == "POST":
        verify_csrf()
        full_name = request.form.get("fullName", "").strip()
        mobile = request.form.get("mobile", "").strip()
        password = request.form.get("password", "")
        confirm = request.form.get("confirmPassword", "")
        pref_lang = request.form.get("preferredLanguage", "தமிழ்").strip()

        if not full_name or len(full_name) < 2:
            error = "Please enter your full name."
        elif not validate_indian_mobile(mobile):
            error = "Please enter a valid 10-digit Indian mobile number (starting with 6–9)."
        elif not validate_password_strength(password):
            error = "Password must be at least 8 characters and include both a letter and a number."
        elif password != confirm:
            error = "Passwords do not match."
        else:
            ok, res = create_farmer(full_name, mobile, password, pref_lang)
            if ok:
                session.clear()
                session.permanent = True
                session["farmer_id"] = res
                session["user_id"] = res
                session["farmer_name"] = full_name
                session["authenticated"] = True
                return redirect(url_for("home"))
            error = str(res)
    return render_template("signup.html", error=error)


@app.route("/logout", methods=["POST"])
def logout():
    verify_csrf()
    session.clear()
    return redirect(url_for("home"))


@app.route("/profile")
@login_required
def profile():
    farmer = get_farmer_by_id(session["farmer_id"])
    history = get_farmer_history(session["farmer_id"])
    return render_template("profile.html", farmer=farmer, history=history)


@app.route("/districts.json")
def districts_json():
    return jsonify(DISTRICTS)


@app.route("/districts_latlon.json")
def districts_latlon_json():
    return send_from_directory(os.path.dirname(__file__), "districts_latlon.json", mimetype="application/json")


@app.route("/manifest.json")
def manifest():
    return send_from_directory(os.path.dirname(__file__), "manifest.json", mimetype="application/manifest+json")


@app.route("/service-worker.js")
def service_worker():
    return send_from_directory(os.path.dirname(__file__), "service-worker.js", mimetype="application/javascript")


@app.errorhandler(404)
def not_found(e):
    return render_template("error.html", error_title="Page Not Found", error_message="The page you are looking for does not exist."), 404


@app.errorhandler(500)
def server_error(e):
    return render_template("error.html", error_title="Server Error", error_message="An unexpected error occurred. Please try again later."), 500


if __name__ == "__main__":
    debug = os.getenv("FLASK_DEBUG", "false").lower() == "true"
    port = int(os.getenv("PORT", "5000"))
    app.run(debug=debug, host="0.0.0.0", port=port)
