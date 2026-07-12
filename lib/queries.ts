'use client'

import { createClient } from '@/lib/supabase/client'
import type {
  Vehicle, Driver, Trip, MaintenanceLog, FuelLog, Expense,
} from '@/lib/types'

// Singleton client for queries
function sb() {
  return createClient()
}

// ─── Vehicles ───────────────────────────────────────────────

export async function fetchVehicles() {
  const { data, error } = await sb()
    .from('vehicles')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as Vehicle[]
}

export async function fetchVehicle(id: string) {
  const { data, error } = await sb()
    .from('vehicles')
    .select('*')
    .eq('id', id)
    .single()
  if (error) throw error
  return data as Vehicle
}

// ─── Drivers ────────────────────────────────────────────────

export async function fetchDrivers() {
  const { data, error } = await sb()
    .from('drivers')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as Driver[]
}

export async function fetchDriverByUserId(userId: string) {
  const { data, error } = await sb()
    .from('drivers')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw error
  return data as Driver | null
}

// ─── Trips ──────────────────────────────────────────────────

export async function fetchTrips() {
  const { data, error } = await sb()
    .from('trips')
    .select('*, vehicle:vehicles(*), driver:drivers(*)')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as Trip[]
}

// ─── Maintenance ────────────────────────────────────────────

export async function fetchMaintenanceLogs() {
  const { data, error } = await sb()
    .from('maintenance_logs')
    .select('*, vehicle:vehicles(*)')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as MaintenanceLog[]
}

// ─── Fuel Logs ──────────────────────────────────────────────

export async function fetchFuelLogs() {
  const { data, error } = await sb()
    .from('fuel_logs')
    .select('*, vehicle:vehicles(*)')
    .order('date', { ascending: false })
  if (error) throw error
  return (data ?? []) as FuelLog[]
}

// ─── Expenses ───────────────────────────────────────────────

export async function fetchExpenses() {
  const { data, error } = await sb()
    .from('expenses')
    .select('*, vehicle:vehicles(*)')
    .order('date', { ascending: false })
  if (error) throw error
  return (data ?? []) as Expense[]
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
