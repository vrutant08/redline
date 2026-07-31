'use client'

import { createClient } from '@/lib/supabase/client'
import type {
  Vehicle, Driver, Trip, MaintenanceLog, FuelLog, Expense,
} from '@/lib/types'
import {
  vehicles as mockVehicles,
  drivers as mockDrivers,
  trips as mockTrips,
  maintenanceLogs as mockMaintenance,
  fuelLogs as mockFuel,
  expenses as mockExpenses,
} from '@/lib/data'

// Singleton client for queries
function sb() {
  return createClient()
}

// Convert lib/data format to Supabase schema format for seamless fallback
const fallbackVehicles: Vehicle[] = mockVehicles.map((v) => ({
  id: v.id,
  registration_number: v.reg,
  name: v.name,
  model: v.name,
  type: v.type,
  max_load_capacity: v.capacityKg,
  odometer: v.odometerKm,
  acquisition_cost: v.acquisitionCost,
  status: v.status,
  region: v.region,
  created_at: new Date().toISOString(),
}))

const fallbackDrivers: Driver[] = mockDrivers.map((d) => ({
  id: d.id,
  user_id: null,
  name: d.name,
  license_number: d.licenseNo,
  license_category: 'Heavy Freight',
  license_expiry_date: d.licenseExpiry,
  contact_number: '+91-9876543210',
  safety_score: d.safetyScore,
  status: d.status === 'On Duty' ? 'Available' : d.status,
  created_at: new Date().toISOString(),
}))

const fallbackTrips: Trip[] = mockTrips.map((t) => {
  const v = fallbackVehicles.find((veh) => veh.id === t.vehicleId)
  const d = fallbackDrivers.find((drv) => drv.id === t.driverId)
  return {
    id: t.id,
    source: t.origin,
    destination: t.destination,
    vehicle_id: t.vehicleId,
    driver_id: t.driverId,
    cargo_weight: t.cargoKg,
    planned_distance: t.distanceKm,
    actual_distance: t.distanceKm,
    fuel_consumed: 120,
    status: t.status,
    created_at: new Date().toISOString(),
    dispatched_at: new Date().toISOString(),
    completed_at: null,
    vehicle: v,
    driver: d,
  }
})

const fallbackMaintenance: MaintenanceLog[] = mockMaintenance.map((m) => {
  const v = fallbackVehicles.find((veh) => veh.id === m.vehicleId)
  return {
    id: m.id,
    vehicle_id: m.vehicleId,
    description: m.description,
    cost: m.cost,
    status: m.status === 'Open' ? 'Active' : 'Closed',
    created_at: m.openedAt,
    closed_at: m.closedAt,
    vehicle: v,
  }
})

const fallbackFuel: FuelLog[] = mockFuel.map((f) => {
  const v = fallbackVehicles.find((veh) => veh.id === f.vehicleId)
  return {
    id: f.id,
    vehicle_id: f.vehicleId,
    trip_id: null,
    liters: f.liters,
    cost: f.cost,
    date: f.date,
    vehicle: v,
  }
})

const fallbackExpenses: Expense[] = mockExpenses.map((e) => {
  const v = fallbackVehicles.find((veh) => veh.id === e.vehicleId)
  return {
    id: e.id,
    vehicle_id: e.vehicleId,
    type: e.category.toLowerCase() === 'fuel' ? 'other' : (e.category.toLowerCase() as any),
    amount: e.amount,
    date: e.date,
    description: e.note,
    vehicle: v,
  }
})

// ─── Vehicles ───────────────────────────────────────────────

export async function fetchVehicles() {
  try {
    const { data, error } = await sb()
      .from('vehicles')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) throw error
    return (data ?? []) as Vehicle[]
  } catch (err) {
    console.warn('Supabase fetchVehicles failed, using fallback data:', err)
    return fallbackVehicles
  }
}

export async function fetchVehicle(id: string) {
  try {
    const { data, error } = await sb()
      .from('vehicles')
      .select('*')
      .eq('id', id)
      .single()
    if (error) throw error
    return data as Vehicle
  } catch (err) {
    console.warn('Supabase fetchVehicle failed, using fallback data:', err)
    return fallbackVehicles.find((v) => v.id === id) ?? fallbackVehicles[0]
  }
}

// ─── Drivers ────────────────────────────────────────────────

export async function fetchDrivers() {
  try {
    const { data, error } = await sb()
      .from('drivers')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) throw error
    return (data ?? []) as Driver[]
  } catch (err) {
    console.warn('Supabase fetchDrivers failed, using fallback data:', err)
    return fallbackDrivers
  }
}

export async function fetchDriverByUserId(userId: string) {
  try {
    const { data, error } = await sb()
      .from('drivers')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle()
    if (error) throw error
    return data as Driver | null
  } catch (err) {
    console.warn('Supabase fetchDriverByUserId failed, using fallback data:', err)
    return fallbackDrivers[0]
  }
}

// ─── Trips ──────────────────────────────────────────────────

export async function fetchTrips() {
  try {
    const { data, error } = await sb()
      .from('trips')
      .select('*, vehicle:vehicles(*), driver:drivers(*)')
      .order('created_at', { ascending: false })
    if (error) throw error
    return (data ?? []) as Trip[]
  } catch (err) {
    console.warn('Supabase fetchTrips failed, using fallback data:', err)
    return fallbackTrips
  }
}

// ─── Maintenance ────────────────────────────────────────────

export async function fetchMaintenanceLogs() {
  try {
    const { data, error } = await sb()
      .from('maintenance_logs')
      .select('*, vehicle:vehicles(*)')
      .order('created_at', { ascending: false })
    if (error) throw error
    return (data ?? []) as MaintenanceLog[]
  } catch (err) {
    console.warn('Supabase fetchMaintenanceLogs failed, using fallback data:', err)
    return fallbackMaintenance
  }
}

// ─── Fuel Logs ──────────────────────────────────────────────

export async function fetchFuelLogs() {
  try {
    const { data, error } = await sb()
      .from('fuel_logs')
      .select('*, vehicle:vehicles(*)')
      .order('date', { ascending: false })
    if (error) throw error
    return (data ?? []) as FuelLog[]
  } catch (err) {
    console.warn('Supabase fetchFuelLogs failed, using fallback data:', err)
    return fallbackFuel
  }
}

// ─── Expenses ───────────────────────────────────────────────

export async function fetchExpenses() {
  try {
    const { data, error } = await sb()
      .from('expenses')
      .select('*, vehicle:vehicles(*)')
      .order('date', { ascending: false })
    if (error) throw error
    return (data ?? []) as Expense[]
  } catch (err) {
    console.warn('Supabase fetchExpenses failed, using fallback data:', err)
    return fallbackExpenses
  }
}

// ─── KPI Helpers ────────────────────────────────────────────

export async function fetchFleetKpis() {
  const vehicles = await fetchVehicles()
  const trips = await fetchTrips()
  const drivers = await fetchDrivers()

  const active = vehicles.filter((v) => v.status === 'On Trip').length
  const available = vehicles.filter((v) => v.status === 'Available').length
  const inShop = vehicles.filter((v) => v.status === 'In Shop').length
  const retired = vehicles.filter((v) => v.status === 'Retired').length
  const operational = vehicles.length - retired
  const utilization = operational > 0 ? Math.round((active / operational) * 100) : 0
  const activeTrips = trips.filter((t) => t.status === 'Dispatched').length
  const draftTrips = trips.filter((t) => t.status === 'Draft').length
  const onDuty = drivers.filter((d) => d.status === 'Available' || d.status === 'On Trip').length
  const licenseAlerts = drivers.filter((d) => {
    const exp = new Date(d.license_expiry_date)
    const threeMonths = new Date()
    threeMonths.setMonth(threeMonths.getMonth() + 3)
    return exp < threeMonths
  }).length

  return {
    active, available, inShop, retired, utilization,
    activeTrips, draftTrips, onDuty, licenseAlerts, operational,
    totalVehicles: vehicles.length,
    totalDrivers: drivers.length,
  }
}

// ─── CSV helper ─────────────────────────────────────────────

export function csvDownload(filename: string, rows: (string | number)[][]) {
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
