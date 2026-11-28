# 🌾 KisanMitra AI (உழவன் நண்பன்) — Smart Crop & Harvest Intelligence

> **🚀 Live Deployed App:** **https://uzhavan-ai-sigma.vercel.app/**

KisanMitra AI is a multilingual, mobile-first agricultural decision support platform built for Indian farmers using verified government and university datasets (TNAU 2024, CACP MSP 2024–25, IMD, CGWB, and Agmarknet/eNAM).

---

## ✨ Key Features

- **2-Layer Crop Recommendation Engine**
  - **Primary Layer**: Season filter (`Kharif` / `Rabi` / `Summer`), 3-level Soil scoring, Water availability, strict Budget filter, and weighted scoring (`0.3×Soil + 0.3×Water + 0.4×Profit`).
  - **Secondary Layer**: Tamil Nadu Festival & Market Demand ranking.
- **4 Interactive Analytics Graphs (Chart.js)**
  1. **7-Day Weather & Rain Forecast** (OpenWeatherMap / Open-Meteo) with `"Delay Sowing 2 Days"` alert when rain > 60%.
  2. **30-Day Mandi Price Trend + 7-Day Moving Average Forecast** (`7D / 30D / 90D` toggle).
  3. **Top 5 Profit Comparison Bar Chart** (₹/Acre).
  4. **TNAU 2024 Cultivation Cost Breakdown Donut** (Seed, Fertilizer, Labour, Other).
- **38 Verified Tamil Nadu Districts** + 12-State Directory (439 districts) with auto-fill for soils, water level, rainfall, and main mandi.
- **My Farm Diary**: Auto-generated Sow-to-Harvest task timeline with progress ring & persistent completion tracking.
- **Disease Doctor**: Leaf photo analysis (Gemini Vision API) + 12-disease TNAU Symptom Checker with Tamil solutions and 1-click Diary integration.
- **Fertilizer Calculator & Price Alerts**: TNAU 2024 NPK dosage & cost split + `>10%` mandi price jump alerts.
- **Grounded Multilingual Chatbot**: Supports **Tamil, Tanglish, English, Hindi, Telugu, Malayalam, and Kannada** with voice input/output.
- **PWA & PDF Export**: Installable on mobile (`360px` responsive) and exports downloadable PDF crop plans.

---

## 🛠️ Tech Stack

- **Backend**: Python, Flask, SQLite / Supabase PostgreSQL ([supabase_tables.sql](supabase_tables.sql))
- **Frontend**: HTML5, CSS3, Vanilla JS, Chart.js, Web Speech API, PWA Service Worker
- **Hosting**: Vercel Serverless Python ([vercel.json](vercel.json), [api/index.py](api/index.py))

---

## 🌐 Access the App

Open the live deployed application directly in your browser (desktop or mobile):

👉 **https://uzhavan-ai-sigma.vercel.app/**

- **Project Abstract & Model Documentation:** [PROJECT_ABSTRACT.md](PROJECT_ABSTRACT.md)
