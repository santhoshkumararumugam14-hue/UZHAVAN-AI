-- =============================================================================
-- Uzhavan AI — Supabase PostgreSQL Schema (supabase_tables.sql)
-- Paste into Supabase -> SQL Editor -> Run
-- =============================================================================

-- 1. Farms (Farmer profile & saved farm details)
CREATE TABLE IF NOT EXISTS public.farms (
    id BIGSERIAL PRIMARY KEY,
    farmer_name TEXT NOT NULL,
    phone VARCHAR(15) NOT NULL UNIQUE,
    state TEXT NOT NULL DEFAULT 'Tamil Nadu',
    district TEXT NOT NULL,
    soil TEXT NOT NULL,
    water TEXT NOT NULL DEFAULT 'Medium',
    land_acre NUMERIC(6, 2) NOT NULL DEFAULT 1.0,
    preferred_language TEXT NOT NULL DEFAULT 'Tamil',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Farm Diary (Sow-to-Harvest tasks & completion status)
CREATE TABLE IF NOT EXISTS public.farm_diary (
    id BIGSERIAL PRIMARY KEY,
    phone VARCHAR(15) NOT NULL,
    crop_name TEXT NOT NULL,
    district TEXT NOT NULL,
    sow_date DATE NOT NULL,
    harvest_date DATE NOT NULL,
    day_num INTEGER NOT NULL,
    task_date DATE NOT NULL,
    title TEXT NOT NULL,
    done BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Price Alerts (>10% mandi price jump notifications)
CREATE TABLE IF NOT EXISTS public.price_alerts (
    id BIGSERIAL PRIMARY KEY,
    phone VARCHAR(15) NOT NULL,
    crop_name TEXT NOT NULL,
    mandi TEXT NOT NULL,
    old_price NUMERIC(10, 2) NOT NULL,
    new_price NUMERIC(10, 2) NOT NULL,
    pct_change NUMERIC(6, 2) NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Mandi Prices History (30-day trend & 7-day forecast series)
CREATE TABLE IF NOT EXISTS public.mandi_prices_history (
    id BIGSERIAL PRIMARY KEY,
    crop TEXT NOT NULL,
    mandi TEXT NOT NULL,
    price_date DATE NOT NULL,
    price NUMERIC(10, 2) NOT NULL,
    source TEXT NOT NULL DEFAULT 'Agmarknet',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (crop, mandi, price_date)
);

-- 5. Disease History (Leaf scan & Symptom Checker records)
CREATE TABLE IF NOT EXISTS public.disease_history (
    id BIGSERIAL PRIMARY KEY,
    phone VARCHAR(15) NOT NULL,
    crop TEXT NOT NULL,
    district TEXT NOT NULL,
    disease_name TEXT NOT NULL,
    tamil_name TEXT,
    confidence_pct NUMERIC(5, 2),
    solution_tamil TEXT,
    dosage TEXT,
    cost_inr NUMERIC(10, 2),
    source TEXT NOT NULL DEFAULT 'TNAU / Gemini Vision',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- Enable Row Level Security (RLS) + "Allow all" Policy for Demo
-- =============================================================================
ALTER TABLE public.farms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farm_diary ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.price_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mandi_prices_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.disease_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all" ON public.farms;
CREATE POLICY "Allow all" ON public.farms FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all" ON public.farm_diary;
CREATE POLICY "Allow all" ON public.farm_diary FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all" ON public.price_alerts;
CREATE POLICY "Allow all" ON public.price_alerts FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all" ON public.mandi_prices_history;
CREATE POLICY "Allow all" ON public.mandi_prices_history FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all" ON public.disease_history;
CREATE POLICY "Allow all" ON public.disease_history FOR ALL USING (true) WITH CHECK (true);

-- =============================================================================
-- Test INSERT + SELECT Query to Verify Tables Work
-- =============================================================================
INSERT INTO public.farms (farmer_name, phone, state, district, soil, water, land_acre)
VALUES ('Murugan', '9876543210', 'Tamil Nadu', 'Chengalpattu', 'Clay', 'Medium', 2.5)
ON CONFLICT (phone) DO UPDATE SET district = EXCLUDED.district;

SELECT id, farmer_name, phone, district, soil, land_acre, created_at
FROM public.farms
WHERE phone = '9876543210';
