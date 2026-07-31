-- ==========================================
-- REDLINE FLEET CONSOLE - SUPABASE SCHEMA & SEED
-- ==========================================

-- Enable pgcrypto for UUID generation if needed
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ------------------------------------------
-- 1. DROP EXISTING TABLES (FOR CLEAN RESET)
-- ------------------------------------------
DROP TABLE IF EXISTS public.expenses CASCADE;
DROP TABLE IF EXISTS public.fuel_logs CASCADE;
DROP TABLE IF EXISTS public.maintenance_logs CASCADE;
DROP TABLE IF EXISTS public.trips CASCADE;
DROP TABLE IF EXISTS public.drivers CASCADE;
DROP TABLE IF EXISTS public.vehicles CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

-- ------------------------------------------
-- 2. CREATE TABLES
-- ------------------------------------------

-- User Profiles Table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'driver' CHECK (role IN ('fleet_manager', 'driver', 'safety_officer', 'financial_analyst')),
  status TEXT NOT NULL DEFAULT 'Active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Vehicles Table
CREATE TABLE public.vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_number TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  model TEXT,
  type TEXT CHECK (type IN ('Truck', 'Van', 'Bus', 'Trailer')),
  max_load_capacity NUMERIC NOT NULL DEFAULT 0,
  odometer NUMERIC NOT NULL DEFAULT 0,
  acquisition_cost NUMERIC NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Available' CHECK (status IN ('Available', 'On Trip', 'In Shop', 'Retired')),
  region TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Drivers Table
CREATE TABLE public.drivers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  license_number TEXT NOT NULL,
  license_category TEXT,
  license_expiry_date DATE NOT NULL,
  contact_number TEXT,
  safety_score NUMERIC NOT NULL DEFAULT 100,
  status TEXT NOT NULL DEFAULT 'Available' CHECK (status IN ('Available', 'On Trip', 'Off Duty', 'Suspended')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Trips Table
CREATE TABLE public.trips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source TEXT NOT NULL,
  destination TEXT NOT NULL,
  vehicle_id UUID NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
  driver_id UUID NOT NULL REFERENCES public.drivers(id) ON DELETE CASCADE,
  cargo_weight NUMERIC NOT NULL DEFAULT 0,
  planned_distance NUMERIC NOT NULL DEFAULT 0,
  actual_distance NUMERIC,
  fuel_consumed NUMERIC,
  status TEXT NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft', 'Dispatched', 'Completed', 'Cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  dispatched_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ
);

-- Maintenance Logs Table
CREATE TABLE public.maintenance_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id UUID NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  cost NUMERIC NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_at TIMESTAMPTZ
);

-- Fuel Logs Table
CREATE TABLE public.fuel_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id UUID NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
  trip_id UUID REFERENCES public.trips(id) ON DELETE SET NULL,
  liters NUMERIC NOT NULL DEFAULT 0,
  cost NUMERIC NOT NULL DEFAULT 0,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Expenses Table
CREATE TABLE public.expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id UUID NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('toll', 'maintenance', 'other')),
  amount NUMERIC NOT NULL DEFAULT 0,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------
-- 3. ENABLE ROW LEVEL SECURITY (RLS) & PUBLIC ACCESS POLICIES
-- ------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drivers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maintenance_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fuel_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

-- Development policies (Allows anonymous access for dev/testing)
CREATE POLICY "Public Read Profiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Public Read Vehicles" ON public.vehicles FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public Read Drivers" ON public.drivers FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public Read Trips" ON public.trips FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public Read Maintenance" ON public.maintenance_logs FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public Read Fuel Logs" ON public.fuel_logs FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public Read Expenses" ON public.expenses FOR ALL USING (true) WITH CHECK (true);

-- ------------------------------------------
-- 4. INITIAL SEED DATA
-- ------------------------------------------

-- Seed Vehicles
INSERT INTO public.vehicles (id, registration_number, name, model, type, max_load_capacity, odometer, acquisition_cost, status, region) VALUES
('11111111-1111-1111-1111-111111111111', 'MH-12-AB-1001', 'Volvo FH16 Titan', 'FH16 750', 'Truck', 25000, 184200, 145000, 'On Trip', 'Western Corridor'),
('22222222-2222-2222-2222-222222222222', 'DL-01-CD-2002', 'Scania R500 Hauler', 'R500 V8', 'Truck', 28000, 92400, 155000, 'Available', 'Northern Hub'),
('33333333-3333-3333-3333-333333333333', 'KA-05-EF-3003', 'MAN TGX Express', 'TGX 18.510', 'Truck', 20000, 48100, 130000, 'On Trip', 'Southern Route'),
('44444444-4444-4444-4444-444444444444', 'MH-04-GH-4004', 'Mercedes Actros Heavy', 'Actros 2663', 'Truck', 30000, 210500, 170000, 'In Shop', 'Western Corridor'),
('55555555-5555-5555-5555-555555555555', 'HR-26-JK-5005', 'Ford F-MAX Logistics', 'F-MAX 500', 'Truck', 22000, 45100, 125000, 'Available', 'Northern Hub'),
('66666666-6666-6666-6666-666666666666', 'KA-01-LM-6006', 'DAF XF Speedster', 'XF 530', 'Truck', 24000, 115000, 138000, 'On Trip', 'Southern Route'),
('77777777-7777-7777-7777-777777777777', 'MH-43-NP-7007', 'Iveco S-Way Carrier', 'S-Way 570', 'Truck', 21000, 13200, 120000, 'Available', 'Western Corridor'),
('88888888-8888-8888-8888-888888888888', 'UP-32-QR-8008', 'Renault T-High Swift', 'T High 520', 'Truck', 19000, 28400, 118000, 'Available', 'Northern Hub');

-- Seed Drivers
INSERT INTO public.drivers (id, name, license_number, license_category, license_expiry_date, contact_number, safety_score, status) VALUES
('a1111111-1111-1111-1111-111111111111', 'Rajesh Kumar', 'DL-9920140012', 'Heavy Commercial', '2027-08-15', '+91-9876543210', 98, 'On Trip'),
('a2222222-2222-2222-2222-222222222222', 'Amit Sharma', 'DL-8830150044', 'Heavy Commercial', '2026-11-20', '+91-9876543211', 94, 'Available'),
('a3333333-3333-3333-3333-333333333333', 'Vikram Singh', 'DL-7740160088', 'Heavy Freight', '2026-09-10', '+91-9876543212', 91, 'On Trip'),
('a4444444-4444-4444-4444-444444444444', 'Suresh Patel', 'DL-6650170022', 'Heavy Commercial', '2026-08-01', '+91-9876543213', 78, 'Off Duty'),
('a5555555-5555-5555-5555-555555555555', 'Priya Nair', 'DL-5560180066', 'Heavy Freight', '2028-03-30', '+91-9876543214', 99, 'On Trip');

-- Seed Trips
INSERT INTO public.trips (id, source, destination, vehicle_id, driver_id, cargo_weight, planned_distance, status, created_at, dispatched_at) VALUES
('b1111111-1111-1111-1111-111111111111', 'Mumbai', 'Delhi', '11111111-1111-1111-1111-111111111111', 'a1111111-1111-1111-1111-111111111111', 18500, 1420, 'Dispatched', NOW() - INTERVAL '1 day', NOW() - INTERVAL '18 hours'),
('b2222222-2222-2222-2222-222222222222', 'Bengaluru', 'Chennai', '33333333-3333-3333-3333-333333333333', 'a3333333-3333-3333-3333-333333333333', 14000, 350, 'Dispatched', NOW() - INTERVAL '6 hours', NOW() - INTERVAL '4 hours'),
('b3333333-3333-3333-3333-333333333333', 'Ahmedabad', 'Pune', '66666666-6666-6666-6666-666666666666', 'a5555555-5555-5555-5555-555555555555', 16200, 660, 'Dispatched', NOW() - INTERVAL '12 hours', NOW() - INTERVAL '10 hours'),
('b4444444-4444-4444-4444-444444444444', 'Kolkata', 'Hyderabad', '22222222-2222-2222-2222-222222222222', 'a2222222-2222-2222-2222-222222222222', 22000, 1500, 'Draft', NOW(), NULL);

-- Seed Maintenance Logs
INSERT INTO public.maintenance_logs (id, vehicle_id, description, cost, status, created_at) VALUES
('c1111111-1111-1111-1111-111111111111', '44444444-4444-4444-4444-444444444444', 'Transmission check and heavy engine overhaul', 6800, 'Active', NOW() - INTERVAL '3 days'),
('c2222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'Brake pad replacement and wheel alignment', 1250, 'Closed', NOW() - INTERVAL '15 days');

-- Seed Fuel Logs
INSERT INTO public.fuel_logs (id, vehicle_id, liters, cost, date) VALUES
('d1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 420, 714, CURRENT_DATE - 2),
('d2222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333', 65, 111, CURRENT_DATE - 5),
('d3333333-3333-3333-3333-333333333333', '66666666-6666-6666-6666-666666666666', 310, 520, CURRENT_DATE - 1);

-- Seed Expenses
INSERT INTO public.expenses (id, vehicle_id, type, amount, date, description) VALUES
('e1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'toll', 86, CURRENT_DATE - 1, 'National Highway toll tax'),
('e2222222-2222-2222-2222-222222222222', '44444444-4444-4444-4444-444444444444', 'maintenance', 6800, CURRENT_DATE - 3, 'Transmission & engine overhaul'),
('e3333333-3333-3333-3333-333333333333', '22222222-2222-2222-2222-222222222222', 'other', 240, CURRENT_DATE - 4, 'Inter-state commercial transit permit');
