-- ============================================================
-- TransitOps — Supabase Schema
-- Paste this whole file into the Supabase SQL Editor and run once.
-- Safe to re-run: drops/guards included so a second run won't error out.
-- ============================================================

-- Extension needed for gen_random_uuid() — enabled by default on Supabase,
-- this line is just a safety net.
create extension if not exists pgcrypto;

-- ============================================================
-- 1. ENUMS
-- ============================================================

do $$ begin
  create type role_type as enum ('fleet_manager', 'driver', 'safety_officer', 'financial_analyst');
exception when duplicate_object then null; end $$;

do $$ begin
  create type vehicle_status as enum ('Available', 'On Trip', 'In Shop', 'Retired');
exception when duplicate_object then null; end $$;

do $$ begin
  create type driver_status as enum ('Available', 'On Trip', 'Off Duty', 'Suspended');
exception when duplicate_object then null; end $$;

do $$ begin
  create type trip_status as enum ('Draft', 'Dispatched', 'Completed', 'Cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type maintenance_status as enum ('Active', 'Closed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type expense_type as enum ('toll', 'maintenance', 'other');
exception when duplicate_object then null; end $$;

-- ============================================================
-- 2. TABLES
-- ============================================================

-- One row per authenticated user, linked to Supabase's built-in auth.users.
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null unique,
  role role_type not null,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now()
);

create table if not exists vehicles (
  id uuid primary key default gen_random_uuid(),
  registration_number text not null unique,
  name text not null,
  model text,
  type text,
  max_load_capacity numeric not null check (max_load_capacity > 0),
  odometer numeric not null default 0,
  acquisition_cost numeric not null default 0,
  status vehicle_status not null default 'Available',
  region text,
  created_at timestamptz not null default now()
);

create index if not exists idx_vehicles_status on vehicles(status);

create table if not exists drivers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete set null,
  name text not null,
  license_number text not null unique,
  license_category text,
  license_expiry_date date not null,
  contact_number text,
  safety_score numeric not null default 100,
  status driver_status not null default 'Available',
  created_at timestamptz not null default now()
);

create index if not exists idx_drivers_status on drivers(status);
create index if not exists idx_drivers_license_expiry on drivers(license_expiry_date);

create table if not exists trips (
  id uuid primary key default gen_random_uuid(),
  source text not null,
  destination text not null,
  vehicle_id uuid not null references vehicles(id),
  driver_id uuid not null references drivers(id),
  cargo_weight numeric not null check (cargo_weight > 0),
  planned_distance numeric not null,
  actual_distance numeric,
  fuel_consumed numeric,
  status trip_status not null default 'Draft',
  created_at timestamptz not null default now(),
  dispatched_at timestamptz,
  completed_at timestamptz
);

create index if not exists idx_trips_status on trips(status);
create index if not exists idx_trips_vehicle on trips(vehicle_id);
create index if not exists idx_trips_driver on trips(driver_id);

create table if not exists maintenance_logs (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references vehicles(id),
  description text not null,
  cost numeric not null default 0,
  status maintenance_status not null default 'Active',
  created_at timestamptz not null default now(),
  closed_at timestamptz
);

create index if not exists idx_maintenance_vehicle on maintenance_logs(vehicle_id);
create index if not exists idx_maintenance_status on maintenance_logs(status);

create table if not exists fuel_logs (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references vehicles(id),
  trip_id uuid references trips(id),
  liters numeric not null check (liters > 0),
  cost numeric not null check (cost >= 0),
  date date not null default current_date
);

create index if not exists idx_fuel_vehicle on fuel_logs(vehicle_id);

create table if not exists expenses (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references vehicles(id),
  type expense_type not null,
  amount numeric not null check (amount >= 0),
  date date not null default current_date,
  description text
);

create index if not exists idx_expenses_vehicle on expenses(vehicle_id);

-- ============================================================
-- 3. ROLE HELPER (used by RLS policies below)
-- ============================================================

create or replace function get_my_role()
returns role_type
language sql
security definer
stable
as $$
  select role from profiles where id = auth.uid();
$$;

-- ============================================================
-- 4. ROW-LEVEL SECURITY
-- ============================================================

alter table profiles disable row level security;
alter table vehicles disable row level security;
alter table drivers disable row level security;
alter table trips disable row level security;
alter table maintenance_logs disable row level security;
alter table fuel_logs disable row level security;
alter table expenses disable row level security;

-- profiles
drop policy if exists "profiles_select_authenticated" on profiles;
create policy "profiles_select_authenticated" on profiles
  for select to authenticated using (true);

drop policy if exists "profiles_update_own" on profiles;
create policy "profiles_update_own" on profiles
  for update to authenticated using (id = auth.uid());

drop policy if exists "profiles_insert_own" on profiles;
create policy "profiles_insert_own" on profiles
  for insert to authenticated with check (id = auth.uid());

-- vehicles
drop policy if exists "vehicles_select_authenticated" on vehicles;
create policy "vehicles_select_authenticated" on vehicles
  for select to authenticated using (true);

drop policy if exists "vehicles_write_fleet_manager" on vehicles;
create policy "vehicles_write_fleet_manager" on vehicles
  for insert to authenticated with check (get_my_role() = 'fleet_manager');

drop policy if exists "vehicles_update_fleet_manager" on vehicles;
create policy "vehicles_update_fleet_manager" on vehicles
  for update to authenticated using (get_my_role() = 'fleet_manager');

drop policy if exists "vehicles_delete_fleet_manager" on vehicles;
create policy "vehicles_delete_fleet_manager" on vehicles
  for delete to authenticated using (get_my_role() = 'fleet_manager');

-- drivers
drop policy if exists "drivers_select_authenticated" on drivers;
create policy "drivers_select_authenticated" on drivers
  for select to authenticated using (true);

drop policy if exists "drivers_write_fleet_or_safety" on drivers;
create policy "drivers_write_fleet_or_safety" on drivers
  for insert to authenticated with check (get_my_role() in ('fleet_manager', 'safety_officer'));

drop policy if exists "drivers_update_fleet_or_safety" on drivers;
create policy "drivers_update_fleet_or_safety" on drivers
  for update to authenticated using (get_my_role() in ('fleet_manager', 'safety_officer'));

-- trips
drop policy if exists "trips_select_authenticated" on trips;
create policy "trips_select_authenticated" on trips
  for select to authenticated using (true);

drop policy if exists "trips_write_driver_or_fleet" on trips;
create policy "trips_write_driver_or_fleet" on trips
  for insert to authenticated with check (get_my_role() in ('driver', 'fleet_manager'));

drop policy if exists "trips_update_driver_or_fleet" on trips;
create policy "trips_update_driver_or_fleet" on trips
  for update to authenticated using (get_my_role() in ('driver', 'fleet_manager'));

-- maintenance_logs
drop policy if exists "maintenance_select_authenticated" on maintenance_logs;
create policy "maintenance_select_authenticated" on maintenance_logs
  for select to authenticated using (true);

drop policy if exists "maintenance_write_fleet_manager" on maintenance_logs;
create policy "maintenance_write_fleet_manager" on maintenance_logs
  for insert to authenticated with check (get_my_role() = 'fleet_manager');

drop policy if exists "maintenance_update_fleet_manager" on maintenance_logs;
create policy "maintenance_update_fleet_manager" on maintenance_logs
  for update to authenticated using (get_my_role() = 'fleet_manager');

-- fuel_logs
drop policy if exists "fuel_select_authenticated" on fuel_logs;
create policy "fuel_select_authenticated" on fuel_logs
  for select to authenticated using (true);

drop policy if exists "fuel_write_fleet_or_driver" on fuel_logs;
create policy "fuel_write_fleet_or_driver" on fuel_logs
  for insert to authenticated with check (get_my_role() in ('fleet_manager', 'driver'));

-- expenses
drop policy if exists "expenses_select_authenticated" on expenses;
create policy "expenses_select_authenticated" on expenses
  for select to authenticated using (true);

drop policy if exists "expenses_write_fleet_manager" on expenses;
create policy "expenses_write_fleet_manager" on expenses
  for insert to authenticated with check (get_my_role() = 'fleet_manager');

-- ============================================================
-- 5. SEED DATA (vehicles & drivers only — no auth dependency)
-- ============================================================

insert into vehicles (registration_number, name, model, type, max_load_capacity, odometer, acquisition_cost, status, region)
values
  ('VAN-05', 'Van-05', 'Transit 350', 'Van', 500, 12000, 28000, 'Available', 'North'),
  ('VAN-06', 'Van-06', 'Transit 350', 'Van', 500, 8000, 28000, 'Available', 'North'),
  ('TRK-01', 'Truck-01', 'F-650', 'Truck', 2000, 45000, 62000, 'Available', 'South'),
  ('TRK-02', 'Truck-02', 'F-650', 'Truck', 2000, 51000, 62000, 'In Shop', 'South'),
  ('VAN-07', 'Van-07', 'Sprinter', 'Van', 600, 3000, 31000, 'Retired', 'East')
on conflict (registration_number) do nothing;

insert into drivers (name, license_number, license_category, license_expiry_date, contact_number, safety_score, status)
values
  ('Alex Rivera', 'DL-1001', 'Class B', '2027-05-01', '555-0101', 95, 'Available'),
  ('Priya Nair', 'DL-1002', 'Class B', '2026-01-15', '555-0102', 88, 'Available'),
  ('Sam Okafor', 'DL-1003', 'Class A', '2024-11-01', '555-0103', 72, 'Available'),
  ('Jordan Lee', 'DL-1004', 'Class B', '2027-03-10', '555-0104', 60, 'Suspended')
on conflict (license_number) do nothing;

-- ============================================================
-- 6. AUTOMATIC PROFILE CREATION TRIGGER
-- ============================================================

create or replace function public.handle_new_user()
returns trigger
as $$
begin
  insert into public.profiles (id, name, email, role, status)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', 'User'),
    new.email,
    coalesce((new.raw_user_meta_data->>'role')::role_type, 'fleet_manager'::role_type),
    'active'
  );
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
