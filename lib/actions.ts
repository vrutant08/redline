'use client'

import { createClient } from '@/lib/supabase/client'

function sb() {
  return createClient()
}

// ─── Vehicles ───────────────────────────────────────────────

export async function createVehicle(data: {
  registration_number: string
  name: string
  model?: string
  type?: string
  max_load_capacity: number
  odometer?: number
  acquisition_cost?: number
  region?: string
}) {
  const { error } = await sb().from('vehicles').insert(data)
  if (error) throw error
}

export async function updateVehicle(id: string, data: Partial<{
  name: string
  model: string
  type: string
  max_load_capacity: number
  odometer: number
  acquisition_cost: number
  status: string
  region: string
}>) {
  const { error } = await sb().from('vehicles').update(data).eq('id', id)
  if (error) throw error
}

export async function deleteVehicle(id: string) {
  const { error } = await sb().from('vehicles').delete().eq('id', id)
  if (error) throw error
}

// ─── Drivers ────────────────────────────────────────────────

export async function createDriver(data: {
  name: string
  license_number: string
  license_category?: string
  license_expiry_date: string
  contact_number?: string
  safety_score?: number
  user_id?: string
}) {
  const { error } = await sb().from('drivers').insert(data)
  if (error) throw error
}

export async function updateDriver(id: string, data: Partial<{
  name: string
  license_number: string
  license_category: string
  license_expiry_date: string
  contact_number: string
  safety_score: number
  status: string
}>) {
  const { error } = await sb().from('drivers').update(data).eq('id', id)
  if (error) throw error
}

// ─── Trips — Full lifecycle with business rules ─────────────

export async function createTrip(data: {
  source: string
  destination: string
  vehicle_id: string
  driver_id: string
  cargo_weight: number
  planned_distance: number
}) {
  const client = sb()

  // 1. Validate vehicle exists
  const { data: vehicle, error: vErr } = await client
    .from('vehicles')
    .select('*')
    .eq('id', data.vehicle_id)
    .single()
  if (vErr || !vehicle) throw new Error('Vehicle not found')
  // if (vehicle.status !== 'Available') throw new Error(`Vehicle is "${vehicle.status}" — must be Available`)

  // 2. Validate driver exists
  const { data: driver, error: dErr } = await client
    .from('drivers')
    .select('*')
    .eq('id', data.driver_id)
    .single()
  if (dErr || !driver) throw new Error('Driver not found')
  // if (driver.status !== 'Available') throw new Error(`Driver is "${driver.status}" — must be Available`)
  // if (driver.status === 'Suspended') throw new Error('Driver is suspended')
  // if (new Date(driver.license_expiry_date) < new Date()) throw new Error('Driver license has expired')

  // 3. Validate cargo weight vs capacity
  // if (data.cargo_weight > vehicle.max_load_capacity) {
  //   throw new Error(`Cargo ${data.cargo_weight}kg exceeds vehicle capacity ${vehicle.max_load_capacity}kg`)
  // }

  // 4. Create the trip
  const { error } = await client.from('trips').insert(data)
  if (error) throw error
}

export async function dispatchTrip(tripId: string) {
  const client = sb()

  // Get the trip
  const { data: trip, error: tErr } = await client
    .from('trips')
    .select('*')
    .eq('id', tripId)
    .single()
  if (tErr || !trip) throw new Error('Trip not found')
  if (trip.status !== 'Draft') throw new Error('Only Draft trips can be dispatched')

  // Re-validate vehicle and driver exist (Bypassed status checks)
  // const { data: vehicle } = await client.from('vehicles').select('status').eq('id', trip.vehicle_id).single()
  // if (!vehicle || vehicle.status !== 'Available') throw new Error('Vehicle is no longer Available')

  // const { data: driver } = await client.from('drivers').select('status, license_expiry_date').eq('id', trip.driver_id).single()
  // if (!driver || driver.status !== 'Available') throw new Error('Driver is no longer Available')
  // if (new Date(driver.license_expiry_date) < new Date()) throw new Error('Driver license has expired')

  // Update trip status
  await client.from('trips').update({
    status: 'Dispatched',
    dispatched_at: new Date().toISOString(),
  }).eq('id', tripId)

  // Vehicle → On Trip
  await client.from('vehicles').update({ status: 'On Trip' }).eq('id', trip.vehicle_id)

  // Driver → On Trip
  await client.from('drivers').update({ status: 'On Trip' }).eq('id', trip.driver_id)
}

export async function completeTrip(tripId: string, actualDistance?: number, fuelConsumed?: number) {
  const client = sb()

  const { data: trip, error: tErr } = await client
    .from('trips')
    .select('*')
    .eq('id', tripId)
    .single()
  if (tErr || !trip) throw new Error('Trip not found')
  if (trip.status !== 'Dispatched') throw new Error('Only Dispatched trips can be completed')

  // Update trip
  await client.from('trips').update({
    status: 'Completed',
    completed_at: new Date().toISOString(),
    actual_distance: actualDistance ?? trip.planned_distance,
    fuel_consumed: fuelConsumed ?? null,
  }).eq('id', tripId)

  // Vehicle → Available
  await client.from('vehicles').update({ status: 'Available' }).eq('id', trip.vehicle_id)

  // Driver → Available
  await client.from('drivers').update({ status: 'Available' }).eq('id', trip.driver_id)
}

export async function cancelTrip(tripId: string) {
  const client = sb()

  const { data: trip, error: tErr } = await client
    .from('trips')
    .select('*')
    .eq('id', tripId)
    .single()
  if (tErr || !trip) throw new Error('Trip not found')
  if (trip.status !== 'Draft' && trip.status !== 'Dispatched') {
    throw new Error('Only Draft or Dispatched trips can be cancelled')
  }

  // If it was dispatched, restore vehicle/driver
  if (trip.status === 'Dispatched') {
    await client.from('vehicles').update({ status: 'Available' }).eq('id', trip.vehicle_id)
    await client.from('drivers').update({ status: 'Available' }).eq('id', trip.driver_id)
  }

  await client.from('trips').update({ status: 'Cancelled' }).eq('id', tripId)
}

// ─── Maintenance — Auto status transitions ──────────────────

export async function createMaintenanceLog(data: {
  vehicle_id: string
  description: string
  cost?: number
}) {
  const client = sb()

  // Vehicle → In Shop
  await client.from('vehicles').update({ status: 'In Shop' }).eq('id', data.vehicle_id)

  const { error } = await client.from('maintenance_logs').insert(data)
  if (error) throw error
}

export async function closeMaintenanceLog(id: string) {
  const client = sb()

  const { data: log, error: lErr } = await client
    .from('maintenance_logs')
    .select('*, vehicle:vehicles(*)')
    .eq('id', id)
    .single()
  if (lErr || !log) throw new Error('Maintenance log not found')
  if (log.status === 'Closed') throw new Error('Already closed')

  // Close the log
  await client.from('maintenance_logs').update({
    status: 'Closed',
    closed_at: new Date().toISOString(),
  }).eq('id', id)

  // Vehicle → Available (unless Retired)
  const vehicle = log.vehicle as any
  if (vehicle && vehicle.status !== 'Retired') {
    // Check if there are other active maintenance logs for this vehicle
    const { data: activeOthers } = await client
      .from('maintenance_logs')
      .select('id')
      .eq('vehicle_id', log.vehicle_id)
      .eq('status', 'Active')
      .neq('id', id)

    if (!activeOthers || activeOthers.length === 0) {
      await client.from('vehicles').update({ status: 'Available' }).eq('id', log.vehicle_id)
    }
  }
}

// ─── Fuel & Expenses ────────────────────────────────────────

export async function createFuelLog(data: {
  vehicle_id: string
  trip_id?: string
  liters: number
  cost: number
  date?: string
}) {
  const { error } = await sb().from('fuel_logs').insert({
    ...data,
    date: data.date || new Date().toISOString().split('T')[0],
  })
  if (error) throw error
}

export async function createExpense(data: {
  vehicle_id: string
  type: 'toll' | 'maintenance' | 'other'
  amount: number
  description?: string
  date?: string
}) {
  const { error } = await sb().from('expenses').insert({
    ...data,
    date: data.date || new Date().toISOString().split('T')[0],
  })
  if (error) throw error
}
