// Database-aligned types matching the Supabase schema

export type RoleType = 'fleet_manager' | 'driver' | 'safety_officer' | 'financial_analyst'
export type VehicleStatus = 'Available' | 'On Trip' | 'In Shop' | 'Retired'
export type DriverStatus = 'Available' | 'On Trip' | 'Off Duty' | 'Suspended'
export type TripStatus = 'Draft' | 'Dispatched' | 'Completed' | 'Cancelled'
export type MaintenanceStatus = 'Active' | 'Closed'
export type ExpenseType = 'toll' | 'maintenance' | 'other'

export interface Profile {
  id: string
  name: string
  email: string
  role: RoleType
  status: string
  created_at: string
}

export interface Vehicle {
  id: string
  registration_number: string
  name: string
  model: string | null
  type: string | null
  max_load_capacity: number
  odometer: number
  acquisition_cost: number
  status: VehicleStatus
  region: string | null
  created_at: string
}

export interface Driver {
  id: string
  user_id: string | null
  name: string
  license_number: string
  license_category: string | null
  license_expiry_date: string
  contact_number: string | null
  safety_score: number
  status: DriverStatus
  created_at: string
}

export interface Trip {
  id: string
  source: string
  destination: string
  vehicle_id: string
  driver_id: string
  cargo_weight: number
  planned_distance: number
  actual_distance: number | null
  fuel_consumed: number | null
  status: TripStatus
  created_at: string
  dispatched_at: string | null
  completed_at: string | null
  // Joined fields
  vehicle?: Vehicle
  driver?: Driver
}

export interface MaintenanceLog {
  id: string
  vehicle_id: string
  description: string
  cost: number
  status: MaintenanceStatus
  created_at: string
  closed_at: string | null
  // Joined
  vehicle?: Vehicle
}

export interface FuelLog {
  id: string
  vehicle_id: string
  trip_id: string | null
  liters: number
  cost: number
  date: string
  // Joined
  vehicle?: Vehicle
}

export interface Expense {
  id: string
  vehicle_id: string
  type: ExpenseType
  amount: number
  date: string
  description: string | null
  // Joined
  vehicle?: Vehicle
}

// Role display names for UI
export const ROLE_LABELS: Record<RoleType, string> = {
  fleet_manager: 'Fleet Manager',
  driver: 'Driver',
  safety_officer: 'Safety Officer',
  financial_analyst: 'Financial Analyst',
}

export const ALL_ROLES: RoleType[] = ['fleet_manager', 'driver', 'safety_officer', 'financial_analyst']
