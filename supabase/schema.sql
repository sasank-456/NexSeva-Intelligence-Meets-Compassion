-- Supabase Schema for SevakOS

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Volunteers Table
CREATE TABLE IF NOT EXISTS public.volunteers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    full_name TEXT NOT NULL,
    skills TEXT[] DEFAULT '{}',
    wallet_address TEXT,
    karma_points INTEGER DEFAULT 0,
    sbts_minted INTEGER DEFAULT 0,
    status TEXT DEFAULT 'available'
);

-- Need Reports
CREATE TABLE IF NOT EXISTS public.need_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    reporter_name TEXT,
    ward TEXT NOT NULL,
    location_lat DOUBLE PRECISION,
    location_lng DOUBLE PRECISION,
    affected_families INTEGER DEFAULT 0,
    crisis_type TEXT NOT NULL,
    needs TEXT[] DEFAULT '{}',
    notes TEXT,
    severity TEXT DEFAULT 'low',
    source TEXT DEFAULT 'web'
);

-- Ward Scores (CrisisGrid Live Data)
CREATE TABLE IF NOT EXISTS public.ward_scores (
    ward_id TEXT PRIMARY KEY,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    surge_score DOUBLE PRECISION DEFAULT 0.0,
    severity TEXT DEFAULT 'stable',
    active_incidents INTEGER DEFAULT 0,
    people_at_risk INTEGER DEFAULT 0,
    resources_deployed INTEGER DEFAULT 0,
    volunteers_active INTEGER DEFAULT 0,
    geometry JSONB -- GeoJSON for rendering
);

-- KarmaDAO Proposals
CREATE TABLE IF NOT EXISTS public.proposals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    ward_target TEXT NOT NULL,
    funds_requested DOUBLE PRECISION DEFAULT 0.0,
    funds_raised DOUBLE PRECISION DEFAULT 0.0,
    status TEXT DEFAULT 'active'
);

-- Trust Ledger Transactions
CREATE TABLE IF NOT EXISTS public.trust_ledger (
    hash_id TEXT PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    tx_type TEXT NOT NULL,
    sender TEXT,
    payload JSONB,
    prev_hash TEXT
);

-- Enable RLS
ALTER TABLE public.volunteers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.need_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ward_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trust_ledger ENABLE ROW LEVEL SECURITY;

-- Anonymous basic policies (For hackathon/demo purposes, public access)
CREATE POLICY "Enable read access for all users" ON public.volunteers FOR SELECT USING (true);
CREATE POLICY "Enable insert for all users" ON public.volunteers FOR INSERT WITH CHECK (true);

CREATE POLICY "Enable read access for all users" ON public.need_reports FOR SELECT USING (true);
CREATE POLICY "Enable insert for all users" ON public.need_reports FOR INSERT WITH CHECK (true);

CREATE POLICY "Enable read access for all users" ON public.ward_scores FOR SELECT USING (true);
CREATE POLICY "Enable mutate for all users" ON public.ward_scores FOR ALL USING (true);

CREATE POLICY "Enable read access for all users" ON public.proposals FOR SELECT USING (true);
CREATE POLICY "Enable insert for all users" ON public.proposals FOR INSERT WITH CHECK (true);

CREATE POLICY "Enable read access for all users" ON public.trust_ledger FOR SELECT USING (true);
CREATE POLICY "Enable insert for all users" ON public.trust_ledger FOR INSERT WITH CHECK (true);
