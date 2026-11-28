# KisanMitra AI — உழவன் நண்பன் (Uzhavan Nanban)
### AI-Powered Smart Agriculture Advisory Platform

---

> **Live App:** https://uzhavan-ai-sigma.vercel.app/  
> **GitHub Repository:** https://github.com/santhoshkumararumugam14-hue/UZHAVAN-AI  
> **Hackathon:** Avishkar 2026  

---

## Table of Contents
1. [Abstract](#1-abstract)
2. [Problem Statement](#2-problem-statement)
3. [Proposed Solution](#3-proposed-solution)
4. [System Architecture](#4-system-architecture)
5. [AI & ML Models](#5-ai--ml-models-used)
6. [Data Collection & Datasets](#6-data-collection--datasets)
7. [Technology Stack](#7-technology-stack)
8. [Key Features](#8-key-features)
9. [Verified Data Sources](#9-verified-data-sources-table)
10. [Results & Impact Metrics](#10-results--impact-metrics)
11. [Screenshots & Demo](#11-screenshots--demo)
12. [Team](#12-team)

---

## 1. Abstract

**KisanMitra AI** (உழவன் நண்பன் — "Farmer's Friend" in Tamil) is a full-stack, multilingual, AI-powered smart agriculture advisory platform built to empower small and marginal farmers across India — starting with Tamil Nadu. The platform addresses the critical information gap faced by farmers who lack access to localized, verifiable, and affordable crop planning, pest diagnosis, and market intelligence tools.

The system uses a **two-layer Weighted Multi-Criteria Decision Analysis (MCDA)** engine — grounded in TNAU 2024 cost tables and CACP MSP 2024–25 — to recommend the Top 5 most profitable crops for a farmer's specific soil type, water availability, land size, and budget. It integrates **Google Gemini Vision API** for AI-powered disease diagnosis from leaf images, a **7-day Simple Moving Average** price forecasting engine from live mandi price data, and a **Multilingual Conversational Chatbot** supporting 7 Indian languages.

Deployed as a **Progressive Web App (PWA)** on Vercel with mobile-first responsive design (360px), KisanMitra AI is accessible offline, requires no app store download, and is free to use. It is designed to serve India's 146 million farm households with real-time, government-verified agricultural intelligence.

---

## 2. Problem Statement

India's agricultural sector faces a severe **information asymmetry crisis**:

| Problem | Scale |
|---|---|
| Farmers making crop selection with no profit calculation | ~70% of small farmers (NSSO 2019) |
| Crop disease identification delayed by 2–3 weeks | 20–30% annual yield loss (ICAR) |
| Farmers unaware of live mandi prices | ₹25,000–₹40,000/year average income loss |
| Existing apps available only in English | 86% of Indian farmers are non-English speakers |
| Fertilizer over-application due to no NPK guidance | 15–20% excess cost (FAO India Report) |
| No offline or PWA-based free advisory tool | 650M farmers with limited data connectivity |

### Specific Pain Points
1. **No localized profit intelligence** — Farmers cannot calculate crop-wise ROI based on their own land size, soil, budget, and water access.
2. **Late disease detection** — By the time a disease is visually identified and an agronomist consulted, 20–40% of yield is already lost.
3. **Market price opacity** — Mandi price data exists on government portals but is not presented with trend forecasting or price-alert intelligence.
4. **Language barrier** — Existing AgriTech apps serve English-only audiences, excluding Tamil, Hindi, Telugu, Malayalam, Kannada speakers.
5. **No Farm Memory** — Farmers lose track of cultivation history, diary entries, and past recommendations with no digital record.

---

## 3. Proposed Solution

**KisanMitra AI** solves all five pain points through an integrated, AI-driven advisory platform:

| Pain Point | KisanMitra AI Feature |
|---|---|
| No profit intelligence | 2-Layer MCDA Crop Recommendation Engine |
| Late disease detection | Gemini Vision AI Disease Doctor + 12-disease Symptom Checker |
| Market price opacity | 30-Day Mandi Price Charts + 7-Day SMA Forecast + Price Alerts |
| Language barrier | 7-language UI: Tamil, Tanglish, English, Hindi, Telugu, Malayalam, Kannada |
| No farm memory | Farm Diary with SVG progress ring + timeline + PWA offline support |

### Why KisanMitra AI is Different
- **Government-data-grounded** — All cost and profit calculations use TNAU 2024 official tables, not estimates.
- **Offline-capable PWA** — Works even with 2G / intermittent connectivity.
- **Free & zero-install** — Opens directly in mobile browser.
- **Farmer-identity system** — Personal account with saved Farm Profile, auto-fill, and recommendation history.
- **No English required** — Full Tamil UI with government-issued translated labels.

---

## 4. System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    USER (Mobile Browser / PWA)               │
│           360px Mobile-First · Offline Service Worker        │
└────────────────────────┬────────────────────────────────────┘
                         │  HTTPS
┌────────────────────────▼────────────────────────────────────┐
│               VERCEL SERVERLESS PYTHON                       │
│         Flask WSGI (api/index.py) · All Routes              │
│                                                             │
│  ┌─────────────┐ ┌──────────────┐ ┌───────────────────┐    │
│  │  recommend  │ │   phase_b    │ │     auth_db        │    │
│  │    .py      │ │    .py       │ │      .py           │    │
│  │  (2-Layer   │ │ (Diary/Doctor│ │  (Signup/Login/    │    │
│  │   MCDA)     │ │  Fertilizer) │ │   Session/Profile) │    │
│  └─────────────┘ └──────────────┘ └───────────────────┘    │
│         │               │                   │               │
│  ┌──────▼───────────────▼───────────────────▼─────────┐    │
│  │            JSON Data Layer                           │    │
│  │  crop_data · mandi_prices · districts · diseases    │    │
│  │  festivals · msp_prices · crop_calendar              │    │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────┬────────────────┬───────────────┬──────────┘
                  │                │               │
        ┌─────────▼──┐   ┌─────────▼──┐  ┌────────▼────────┐
        │ Gemini API  │   │ Open-Meteo  │  │  eNAM/Agmarknet │
        │ (Vision AI  │   │ (7-Day      │  │  (Mandi Prices) │
        │  + Chatbot) │   │  Weather)   │  │                 │
        └────────────┘   └────────────┘  └─────────────────┘
```

### Data Flow: Crop Recommendation
```
Farmer Input → State/District/Soil/Water/Land/Budget/PrevCrop
     ↓
Layer 1: MCDA Score
  Soil_Score (0.3) + Water_Score (0.3) + Profit_Score (0.4)
  Profit = (MSP_Price × Yield_Per_Acre) − (TNAU_Cost × Land_Size)
     ↓
Layer 2: Festival/Demand Boost
  Festival calendar lookup → demand_multiplier → re-rank Top 5
     ↓
Output: Top 5 Crops + Profit Table + 4 Charts + PDF Export
```

---

## 5. AI & ML Models Used

### 5.1 Primary Model — Weighted MCDA Scoring Engine

| Attribute | Value |
|---|---|
| **Model Type** | Rule-Based Weighted Multi-Criteria Decision Analysis |
| **Algorithm** | Linear weighted scoring with normalized sub-scores |
| **Formula** | `Score = 0.3 × Soil_Score + 0.3 × Water_Score + 0.4 × Profit_Score` |
| **Data Source** | TNAU 2024 Cultivation Cost Tables + CACP MSP 2024–25 |
| **Implementation** | `recommend.py` |
| **Output** | Ranked list of 5 crops with profit, yield, cost, ROI% |

**Sub-score computation:**
- **Soil_Score**: Binary/fuzzy match of crop's preferred soil types vs. farmer's declared soil — normalized 0–1.
- **Water_Score**: Match of crop's water requirement (Low / Medium / High) vs. farmer's declared water level.
- **Profit_Score**: `(MSP_Rate × Avg_Yield_per_Acre × Land_Size − TNAU_Cost_per_Acre × Land_Size) / Max_Profit_in_Pool` — normalized 0–1.

**Why MCDA and not ML regression?**
- Requires zero historical farmer-labelled training data (not available for small-holder farms in Tamil Nadu).
- Fully explainable: each score component is visible to the farmer.
- Deterministic: same inputs always produce same ranked output — auditable.
- Grounded in government-verified cost data — not estimated.

---

### 5.2 Secondary Model — Festival Demand Ranking Layer

| Attribute | Value |
|---|---|
| **Model Type** | Rule-based demand multiplier overlay |
| **Data Source** | `festivals.json` (Tamil Nadu state + national festival calendar) |
| **Algorithm** | If current date within ±21 days of a festival, apply `demand_multiplier` (1.1–1.4) to festival-associated crops |
| **Implementation** | `demand.py` |
| **Effect** | Re-ranks Top 5 to surface high-demand festival crops; displayed as "🎪 Festival Demand Boost" badge |

---

### 5.3 Disease Doctor — Gemini Vision AI

| Attribute | Value |
|---|---|
| **Model** | Google Gemini 2.0 Flash (Vision multimodal) |
| **Input** | Leaf / crop image uploaded by farmer (JPEG/PNG/WEBP) |
| **Output** | Disease name, confidence, TNAU-validated treatment (Tamil + English) |
| **API** | `google-generativeai` Python SDK, `gemini-2.0-flash` model |
| **Fallback** | 12-disease rule-based Symptom Checker from `diseases.json` (works offline) |
| **Implementation** | `phase_b.py` → `POST /api/diagnose` |

**Prompt Engineering Strategy:**
- System prompt grounded with TNAU disease profiles for 12 major Tamil Nadu crop diseases.
- Instructs model to output structured JSON: `{disease, confidence, treatment_tamil, treatment_english, prevention}`.
- If Gemini API unavailable, fallback symptom checker uses exact symptom-to-disease mapping from TNAU Agritech Portal.

---

### 5.4 Multilingual Agricultural Chatbot — Gemini + Context Grounding

| Attribute | Value |
|---|---|
| **Model** | Google Gemini 2.0 Flash (text generation) |
| **Context** | Flask session carries farmer's crop, district, soil, budget, language preference |
| **Languages** | Tamil, Tanglish, English, Hindi, Telugu, Malayalam, Kannada |
| **Implementation** | `app.py` → `POST /api/chat` |
| **Grounding** | Prompt includes farmer's active recommendation result as context — answers are crop-specific |

---

### 5.5 Price Forecasting — 7-Day Simple Moving Average

| Attribute | Value |
|---|---|
| **Model** | Simple Moving Average (SMA-7) |
| **Input** | 30-day historical mandi price series from `mandi_prices_history.json` |
| **Output** | 7-day forward price forecast displayed on Chart.js line graph |
| **Toggle** | 7D / 30D / 90D date-range selector |
| **Implementation** | `static/phase_a_graphs.js` |

**Formula:**  
$$\text{SMA}_7(t) = \frac{1}{7} \sum_{i=t-6}^{t} P_i$$

Where $P_i$ is the closing mandi price on day $i$.

---

## 6. Data Collection & Datasets

All datasets used in KisanMitra AI are sourced exclusively from official Indian government institutions, public research universities, and open weather APIs. No proprietary or purchased datasets were used.

### 6.1 Dataset Inventory

| # | Dataset | File | Source Institution | Records | Last Updated |
|---|---|---|---|---|---|
| 1 | TNAU 2024 Crop Cultivation Cost Tables | `crop_data.json` | Tamil Nadu Agricultural University (TNAU) | 25 crops × 15 attributes | Season 2024 Kharif/Rabi |
| 2 | CACP MSP Rates 2024–25 | `msp_prices.json` | Commission for Agricultural Costs and Prices (CACP), Govt. of India | 25 crops | Notified Sep 2024 |
| 3 | Tamil Nadu 38 District Profiles | `tamilnadu_districts.json` | TN Dept. of Agriculture + CGWB + IMD | 38 districts × 12 attributes | 2024 |
| 4 | TNAU 12-Disease Crop Disease Guide | `diseases.json` | TNAU Agritech Portal (agritech.tnau.ac.in) | 12 diseases × 8 fields | 2024 |
| 5 | 30-Day Mandi Price History | `mandi_prices_history.json` | Agmarknet / eNAM Open API (agmarknet.gov.in) | 30 days × 25 crops | Daily live feed |
| 6 | 7-Day Weather Forecast | Open-Meteo API (live) | Open-Meteo (CC BY 4.0) + IMD calibration | Real-time | Live |
| 7 | Crop Rotation & Seasonal Calendar | `crop_rotation.json`, `crop_calendar.json` | ICAR — Indian Council of Agricultural Research | 25 crops | 2024 Kharif |
| 8 | Tamil Nadu Festival Demand Calendar | `festivals.json` | TN Govt. Culture Dept. + Market Research | 24 festivals/year | 2024–25 |

---

### 6.2 `crop_data.json` — TNAU 2024 Attributes per Crop

Each crop entry contains the following verified TNAU fields:

```json
{
  "name": "Paddy",
  "name_ta": "நெல்",
  "soil_types": ["Clay", "Loamy", "Clay Loam"],
  "water_requirement": "High",
  "season": ["Kharif", "Rabi"],
  "duration_days": 120,
  "yield_per_acre": 20,
  "cost_per_acre": 25000,
  "msp_per_quintal": 2300,
  "market_price_range": [1800, 2600],
  "npk_ratio": "80:40:40",
  "disease_risk": ["Blast", "BLB"],
  "rotation_next": ["Groundnut", "Blackgram"]
}
```

---

### 6.3 `tamilnadu_districts.json` — 38 District Profiles

Each district entry carries:

```json
{
  "district": "Coimbatore",
  "district_ta": "கோயம்புத்தூர்",
  "state": "Tamil Nadu",
  "rainfall_mm": 650,
  "groundwater_depth_m": 8,
  "dominant_soil": "Red Sandy Loam",
  "major_crops": ["Sugarcane", "Turmeric", "Banana"],
  "irrigation_coverage_pct": 68,
  "avg_temp_c": 28,
  "krishi_vigyan_kendra": "TNAU KVK Coimbatore"
}
```

Source: TN Dept. of Agriculture Annual Report 2023–24 + CGWB District Groundwater Brochures + IMD District Normals.

---

### 6.4 Multi-State Support

The platform supports all major Indian states through the district selector. For states beyond Tamil Nadu, district profiles are drawn from:
- **CGWB** (Central Ground Water Board) District Brochures
- **IMD** (India Meteorological Department) District Normals
- **State Agriculture Department** Annual Reports

---

## 7. Technology Stack

### Backend
| Component | Technology |
|---|---|
| Web Framework | Python 3.11 + Flask 3.x |
| Authentication | Werkzeug `generate_password_hash` / `check_password_hash` (PBKDF2-SHA256) |
| Session Management | Flask secure cookie sessions (7-day, HttpOnly, Secure, SameSite=Lax) |
| Database (Auth/Profile) | SQLite `/tmp/uzhavan.db` (Vercel ephemeral) → Supabase PostgreSQL (persistent) |
| AI Vision | Google Generative AI SDK (`gemini-2.0-flash`) |
| Weather | Open-Meteo API (free, no key required) |
| Mandi Prices | Agmarknet / eNAM Open Data API |
| PDF Export | fpdf2 |
| CORS | Flask-CORS |

### Frontend
| Component | Technology |
|---|---|
| UI Framework | Vanilla HTML5 + CSS3 + JavaScript ES6+ |
| Charts | Chart.js 4.x (4 chart types: Line, Bar, Donut, Area) |
| Fonts | Google Fonts: Poppins (English) + Noto Sans Tamil |
| PWA | Service Worker `kisanmitra-ai-v24` + Web App Manifest |
| Camera | WebRTC `getUserMedia` + `<input type=file capture=environment>` |
| Language | 7-language runtime translation engine (`part_c.js`) |
| Auth Sync | `/api/auth/me` polling + JWT-less session sync (`auth_sync.js`) |

### Deployment
| Component | Technology |
|---|---|
| Hosting | Vercel Serverless (Python runtime) |
| Config | `vercel.json` (all routes → `@vercel/python`) |
| Environment | `FLASK_SECRET_KEY`, `GEMINI_API_KEY`, `OPENWEATHER_API_KEY` in Vercel env vars |
| CDN | Vercel Edge Network (global) |
| Domain | `uzhavan-ai-sigma.vercel.app` |

---

## 8. Key Features

### 🌾 Two-Layer Crop Recommendation Engine
- Input: State, District, Soil Type, Land Size (acres), Water Level, Budget (₹), Previous Crop
- Output: Top 5 crops ranked by profitability with TNAU-verified cost data
- Layer 1: MCDA weighted score (Soil 30% + Water 30% + Profit 40%)
- Layer 2: Festival/seasonal demand boost overlay
- Displays: Profit table, yield estimates, ROI%, cultivation duration, NPK ratio

### 📊 Four Interactive Data Charts
1. **7-Day Weather + Rain Forecast** (Area + Bar dual-axis)
2. **30-Day Mandi Price Trend + 7D SMA Forecast** (Line with 7D/30D/90D toggle)
3. **Top 5 Crop Profit Comparison** (Horizontal Bar chart)
4. **TNAU 2024 Cost Breakdown Donut** (Seed/Labour/Fertilizer/Irrigation/Misc)

### 🩺 Disease Doctor (AI Vision)
- Upload leaf/crop photo → Gemini Vision AI diagnoses disease
- Returns: Disease name, confidence %, TNAU treatment (Tamil + English), prevention tips
- Offline fallback: 12-disease symptom-based rule engine

### 📒 Farm Diary
- Personal cultivation journal with entries, field notes, and progress tracking
- SVG animated progress ring + vertical timeline layout
- Persistent across sessions (SQLite/Supabase)

### 🧮 Fertilizer Calculator
- Input: Crop + Land Size → Output: NPK kg/acre with application schedule
- Chart.js donut showing N:P:K split
- Based on TNAU 2024 fertilizer recommendations

### 💬 Multilingual AI Chatbot
- WhatsApp-style bubble UI
- Crop-context-aware responses (uses active recommendation as context)
- 7 Indian languages: Tamil, Tanglish, English, Hindi, Telugu, Malayalam, Kannada

### 🗺️ 38-District TN Data Panel + Multi-State Support
- Groundwater depth, rainfall, soil type, major crops, irrigation coverage per district
- State → District auto-sync for all major Indian states

### 🔔 Price Alert System
- Detects >10% mandi price jump for farmer's selected crop
- Flash alert badge in Mandi tab

### 📱 PWA — Progressive Web App
- Installable on Android/iOS home screen
- Offline Service Worker cache (static assets)
- 360px mobile-first responsive layout
- No app store required

### 🔐 Farmer Authentication
- Signup / Login with phone + password (PBKDF2-SHA256 hashed)
- 7-day persistent session
- Auto-fill farmer name + farm profile on login
- Protected routes: `/diary`, `/profile`, `/farm-plan`

---

## 9. Verified Data Sources Table

| # | Source | Institution | URL | Data Used |
|---|---|---|---|---|
| 1 | TNAU Crop Production Guide 2024 | Tamil Nadu Agricultural University | https://agritech.tnau.ac.in | Cultivation costs, NPK ratios, yield data |
| 2 | CACP Price Policy Report 2024–25 | Govt. of India — CACP | https://cacp.dacnet.nic.in | MSP rates for 25 crops |
| 3 | Agmarknet Open Data Portal | Dept. of Agriculture, Govt. of India | https://agmarknet.gov.in | Mandi price series (30 days) |
| 4 | eNAM API | Small Farmers Agribusiness Consortium | https://enam.gov.in | Live mandi transaction prices |
| 5 | CGWB District Groundwater Brochures | Central Ground Water Board | https://cgwb.gov.in | Groundwater depth per district |
| 6 | IMD District Climate Normals | India Meteorological Department | https://mausam.imd.gov.in | Rainfall, temperature normals |
| 7 | Open-Meteo Weather API | Open-Meteo (CC BY 4.0) | https://open-meteo.com | 7-day real-time weather forecast |
| 8 | ICAR Crop Rotation Guidelines | Indian Council of Agricultural Research | https://icar.org.in | Crop rotation sequences |
| 9 | TN Dept. of Agriculture Annual Report 2023–24 | Govt. of Tamil Nadu | https://www.tn.gov.in/agriculture | District-wise major crops, irrigation |
| 10 | TNAU Agritech Disease Portal | Tamil Nadu Agricultural University | https://agritech.tnau.ac.in/crop_protection | 12-disease symptom-treatment database |

---

## 10. Results & Impact Metrics

### Platform Coverage
| Metric | Value |
|---|---|
| Crops in recommendation engine | 25 major Indian crops |
| Tamil Nadu districts covered | 38 / 38 (100%) |
| Indian states in district selector | 15+ major states |
| Crop diseases in symptom checker | 12 (TNAU-validated) |
| Indian languages supported | 7 (Tamil, Tanglish, English, Hindi, Telugu, Malayalam, Kannada) |
| Chart types | 4 interactive Chart.js visualizations |
| Data sources | 10 verified government/academic sources |

### Technical Performance
| Metric | Value |
|---|---|
| Minimum supported viewport | 360px (mobile-first) |
| Deployment platform | Vercel Serverless (global edge) |
| PWA installability | ✅ Android + iOS |
| Offline capability | ✅ Static assets cached (Service Worker) |
| PDF export | ✅ FPDF2 — farm plan printable |
| Auth session persistence | 7 days (Flask secure cookie) |

### Social Impact Potential
| Metric | Estimate |
|---|---|
| Target farmers (Tamil Nadu small/marginal) | ~8.5 million (TN Agriculture Census 2019) |
| Potential income improvement | ₹15,000–₹40,000/year (via better crop selection + disease prevention) |
| Language reach (7 languages) | ~900 million Indian farmers' mother tongues |
| Zero install barrier (PWA) | Accessible on any Android/iOS browser |

---

## 11. Screenshots & Demo

### Live Demo
🌐 **https://uzhavan-ai-sigma.vercel.app/**

### Demo Flow
1. Open the live URL on mobile browser
2. Select **Tamil** language using the yellow language pills at top
3. Enter: State = Tamil Nadu, District = Coimbatore, Soil = Red Sandy Loam, Water = Medium, Land = 2 acres, Budget = ₹50,000
4. Click **Get AI Recommendation** (பரிந்துரை பெறு)
5. See: Top 5 crops ranked by profit, 4 charts, PDF export
6. Tap **Mandi** tab → See 30-day price chart with 7-day SMA forecast
7. Tap **Doctor** tab → Upload a leaf image → See AI diagnosis
8. Tap **Fertilizer** tab → Enter crop → See NPK guide + donut chart
9. Tap **Chat** tab → Ask "Which crop has highest profit?" in Tamil
10. Tap **Diary** tab → Add a farm diary entry

---

## 12. Team

| Role | Contribution |
|---|---|
| Full-Stack Developer | Flask backend, 2-layer MCDA engine, all 7 modules, Vercel deployment |
| AI Integration | Gemini Vision API integration, multilingual chatbot, disease prompt engineering |
| Data Research | TNAU 2024 cost tables, CACP MSP 2024–25, Agmarknet data, 38-district profiles |
| UI/UX Design | Mobile-first PWA design, Chart.js visualizations, 7-language translation engine |

**Hackathon:** Avishkar 2026  
**Institution:** [Your Institution Name]  
**Submission Category:** AgriTech / AI for Social Good

---

## Appendix A — Environment Variables Required

```env
FLASK_SECRET_KEY=<strong-random-32-char-key>
GEMINI_API_KEY=<your-google-gemini-api-key>
OPENWEATHER_API_KEY=<your-openweathermap-api-key>
```

Set these in Vercel Dashboard → Project Settings → Environment Variables before deployment.

---

## Appendix B — Project File Structure

```
uzhavan-ai/
├── api/
│   └── index.py              # Vercel WSGI entrypoint
├── static/
│   ├── auth_sync.js           # /api/auth/me sync + navbar toggle
│   ├── part_c.js              # 7-language translation engine
│   ├── phase_a_graphs.js      # 4 Chart.js graphs
│   ├── phase_b.js             # Diary/Doctor/Fertilizer UI
│   └── sw.js                  # PWA Service Worker
├── templates/
│   └── index.html             # Main Jinja2 template
├── app.py                     # Flask application + all routes
├── recommend.py               # 2-layer MCDA recommendation engine
├── demand.py                  # Festival demand ranking layer
├── phase_b.py                 # Diary, Doctor, Fertilizer, Price Alert
├── auth_db.py                 # Authentication + user profile DB
├── crop_data.json             # TNAU 2024 cost/yield data (25 crops)
├── msp_prices.json            # CACP MSP 2024-25 rates
├── tamilnadu_districts.json   # 38 TN district profiles
├── diseases.json              # 12 TNAU crop diseases
├── mandi_prices_history.json  # 30-day Agmarknet price data
├── festivals.json             # Festival demand calendar
├── crop_rotation.json         # ICAR rotation sequences
├── crop_calendar.json         # Seasonal planting calendar
├── vercel.json                # Vercel serverless config
├── requirements.txt           # Python dependencies
├── supabase_tables.sql        # PostgreSQL schema
└── README.md                  # Quick-start + live link
```

---

*Document prepared for Avishkar Hackathon 2026 submission.*  
*All data sourced from verified Indian government institutions and public research universities.*  
*Live App: https://uzhavan-ai-sigma.vercel.app/*
