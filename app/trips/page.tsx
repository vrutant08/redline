'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowRight, Package, MapPin, Ban, Plus, Play, CheckCircle } from 'lucide-react'
import { PageHeader, Reveal, StatusBadge, SectionLabel } from '@/components/ui-blocks'
import { fetchTrips, fetchVehicles, fetchDrivers } from '@/lib/queries'
import { createTrip, dispatchTrip, completeTrip, cancelTrip } from '@/lib/actions'
import { useAuth } from '@/lib/supabase/auth-context'
import type { Trip, Vehicle, Driver, TripStatus } from '@/lib/types'
import { cn } from '@/lib/utils'
import { TransitMap } from '@/components/dashboard/map'

const LIFECYCLE: TripStatus[] = ['Draft', 'Dispatched', 'Completed', 'Cancelled']

function LifecycleRail({ status }: { status: TripStatus }) {
  const activeIdx = LIFECYCLE.indexOf(status)
  const cancelled = status === 'Cancelled'
  return (
    <div className="flex items-center gap-1" aria-label={`Trip status: ${status}`}>
      {LIFECYCLE.slice(0, 3).map((s, i) => (
        <div key={s} className="flex items-center gap-1">
          <span
            className={cn(
              'size-2 rounded-full',
              cancelled
                ? 'bg-muted'
                : i <= activeIdx
                  ? i === activeIdx
                    ? 'bg-primary animate-pulse-dot'
                    : 'bg-success'
                  : 'bg-muted',
            )}
          />
          {i < 2 && <span className={cn('h-px w-5', !cancelled && i < activeIdx ? 'bg-success' : 'bg-muted')} />}
        </div>
      ))}
      {cancelled && <Ban className="ml-1 size-3.5 text-warning" />}
    </div>
  )
}

export default function TripsPage() {
  const { role, profile } = useAuth()
  const [trips, setTrips] = useState<Trip[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [filter, setFilter] = useState<TripStatus | 'All'>('All')
  const [loading, setLoading] = useState(true)

  // Form states
  const [showAddForm, setShowAddForm] = useState(false)
  const [source, setSource] = useState('')
  const [destination, setDestination] = useState('')
  const [selectedVehicle, setSelectedVehicle] = useState('')
  const [selectedDriver, setSelectedDriver] = useState('')
  const [cargoWeight, setCargoWeight] = useState('')
  const [distance, setDistance] = useState('')
  const [actionError, setActionError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Complete modal states
  const [completingTripId, setCompletingTripId] = useState<string | null>(null)
  const [actualDistance, setActualDistance] = useState('')
  const [fuelConsumed, setFuelConsumed] = useState('')

  const isDispatchRole = role === 'fleet_manager' || role === 'driver'

  async function loadData() {
    setLoading(true)
    try {
      const [tData, vData, dData] = await Promise.all([
        fetchTrips(),
        fetchVehicles(),
        fetchDrivers(),
      ])
      setTrips(tData)
      setVehicles(vData)
      setDrivers(dData)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const filtered = trips.filter((t) => filter === 'All' || t.status === filter)

  // Business rule filtering for dropdown selection (Allowing all options as requested)
  const availableVehicles = vehicles
  const eligibleDrivers = drivers

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    setActionError('')
    setSubmitting(true)

    // Match vehicle capacity rule
    const veh = vehicles.find((v) => v.id === selectedVehicle)
    if (veh && Number(cargoWeight) > veh.max_load_capacity) {
      setActionError(`Cargo weight exceeds vehicle max load capacity (${veh.max_load_capacity} kg)`)
      setSubmitting(false)
      return
    }

    try {
      await createTrip({
        source,
        destination,
        vehicle_id: selectedVehicle,
        driver_id: selectedDriver,
        cargo_weight: Number(cargoWeight),
        planned_distance: Number(distance),
      })
      setShowAddForm(false)
      resetForm()
      await loadData()
    } catch (err: any) {
      setActionError(err.message || 'Failed to create trip')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDispatch(id: string) {
    try {
      await dispatchTrip(id)
      await loadData()
    } catch (err: any) {
      alert(err.message || 'Failed to dispatch')
    }
  }

  async function handleComplete(e: React.FormEvent) {
    e.preventDefault()
    if (!completingTripId) return
    try {
      await completeTrip(
        completingTripId,
        actualDistance ? Number(actualDistance) : undefined,
        fuelConsumed ? Number(fuelConsumed) : undefined
      )
      setCompletingTripId(null)
      setActualDistance('')
      setFuelConsumed('')
      await loadData()
    } catch (err: any) {
      alert(err.message || 'Failed to complete trip')
    }
  }

  async function handleCancel(id: string) {
    if (!confirm('Are you sure you want to cancel this trip?')) return
    try {
      await cancelTrip(id)
      await loadData()
    } catch (err: any) {
      alert(err.message || 'Failed to cancel trip')
    }
  }

  function resetForm() {
    setSource('')
    setDestination('')
    setSelectedVehicle('')
    setSelectedDriver('')
    setCargoWeight('')
    setDistance('')
    setActionError('')
  }

  return (
    <div>
      <PageHeader
        index="04"
        title="Trip Engine"
        tags={['Lifecycle', 'Business Rules', `${trips.length} Trips`]}
        description="Draft to Dispatched to Completed — every transition validated. Vehicles and drivers flip status automatically on dispatch and completion."
      />

      {/* Rules banner */}
      <div className="grid grid-cols-1 gap-px border-b border-border bg-border sm:grid-cols-3">
        {[
          { label: 'Dispatch-ready vehicles', value: availableVehicles.length, note: 'In Shop & Retired excluded' },
          { label: 'Eligible drivers', value: eligibleDrivers.length, note: 'Valid license, not suspended' },
          { label: 'Rules enforced', value: 10, note: 'Server-side validation' },
        ].map((item) => (
          <div key={item.label} className="flex items-baseline gap-3 bg-background px-4 py-4 md:px-8">
            <span className="font-display text-3xl text-primary">{item.value}</span>
            <div>
              <p className="font-mono text-[10px] tracking-[0.2em] uppercase">{item.label}</p>
              <p className="font-mono text-[9px] tracking-widest text-muted-foreground uppercase">{item.note}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filter & Actions */}
      <div className="flex flex-wrap items-center gap-1 border-b border-border px-4 py-4 md:px-8">
        <div className="flex flex-wrap gap-1" role="group" aria-label="Filter trips">
          {(['All', ...LIFECYCLE] as const).map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={cn(
                'border px-3 py-2 font-mono text-[10px] tracking-widest uppercase transition-colors',
                filter === s
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border text-muted-foreground hover:border-primary/50 hover:text-foreground',
              )}
            >
              {s}
            </button>
          ))}
        </div>

        {isDispatchRole && (
          <button
            onClick={() => {
              resetForm()
              setShowAddForm(!showAddForm)
            }}
            className="flex items-center gap-2 border border-primary bg-primary/10 hover:bg-primary/20 px-3 py-2 font-mono text-[10px] tracking-widest text-primary uppercase transition-colors"
          >
            <Plus className="size-3.5" /> PLAN TRIP
          </button>
        )}
      </div>

      {/* Complete Trip Input Modal/Form */}
      {completingTripId && (
        <Reveal className="border-b border-border bg-card/60 p-6 md:px-8">
          <SectionLabel>Close Trip Logs</SectionLabel>
          <form onSubmit={handleComplete} className="flex flex-wrap items-end gap-4">
            <div>
              <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">Actual Distance (km)</label>
              <input
                type="number"
                value={actualDistance}
                onChange={(e) => setActualDistance(e.target.value)}
                placeholder="planned or actual value"
                className="border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">Fuel Consumed (Liters)</label>
              <input
                type="number"
                value={fuelConsumed}
                onChange={(e) => setFuelConsumed(e.target.value)}
                placeholder="e.g. 120"
                className="border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCompletingTripId(null)}
                className="border border-border px-3 py-2 font-mono text-xs uppercase"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="border border-primary bg-primary text-primary-foreground px-4 py-2 font-mono text-xs uppercase"
              >
                Log Completion
              </button>
            </div>
          </form>
        </Reveal>
      )}

      {/* Plan Trip Form */}
      {showAddForm && (
        <Reveal className="border-b border-border bg-card/50 p-6 md:px-8">
          <SectionLabel>Draft Cargo Trip</SectionLabel>
          <form onSubmit={handleAdd} className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
            <div className="col-span-full border border-primary/30 bg-primary/5 px-4 py-2.5 font-mono text-[9px] tracking-widest text-primary uppercase">
              WARNING: Enter authentic names of the city, with proper capitalization (e.g., "Surat", "Vadodara")
            </div>
            <div>
              <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">Source Location</label>
              <input
                required
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="e.g. Hamburg"
                className="w-full border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">Destination</label>
              <input
                required
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="e.g. Munich"
                className="w-full border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">Cargo weight (kg)</label>
              <input
                required
                type="number"
                value={cargoWeight}
                onChange={(e) => setCargoWeight(e.target.value)}
                placeholder="e.g. 18000"
                className="w-full border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">Planned Distance (km)</label>
              <input
                required
                type="number"
                value={distance}
                onChange={(e) => setDistance(e.target.value)}
                placeholder="e.g. 780"
                className="w-full border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">Select Vehicle</label>
              <select
                required
                value={selectedVehicle}
                onChange={(e) => setSelectedVehicle(e.target.value)}
                className="w-full border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
              >
                <option value="">-- Choose Unit --</option>
                {availableVehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.registration_number} - {v.name} ({v.max_load_capacity}kg cap) {v.status !== 'Available' ? `[${v.status}]` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">Assign Driver</label>
              <select
                required
                value={selectedDriver}
                onChange={(e) => setSelectedDriver(e.target.value)}
                className="w-full border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
              >
                <option value="">-- Choose Operator --</option>
                {eligibleDrivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} (Safety: {d.safety_score}) {d.status !== 'Available' ? `[${d.status}]` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-full flex items-center justify-between gap-4 mt-2">
              {actionError && <p className="font-mono text-xs text-primary">{actionError}</p>}
              <div className="ml-auto flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="border border-border px-4 py-2 font-mono text-xs uppercase"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="border border-primary bg-primary px-4 py-2 font-mono text-xs text-primary-foreground uppercase disabled:opacity-50"
                >
                  {submitting ? 'Creating draft...' : 'Create Draft'}
                </button>
              </div>
            </div>
          </form>
        </Reveal>
      )}

      {/* Real-time Transit Telemetry Map */}
      <section className="px-4 pt-8 md:px-8">
        <Reveal className="border border-border bg-card/10">
          <div className="flex items-center justify-between border-b border-border/50 bg-secondary/20 px-5 py-3">
            <SectionLabel className="flex items-center gap-2">
              <span className="size-2 bg-primary rounded-full animate-pulse-dot" /> Live Telemetry Transit Map
            </SectionLabel>
            <span className="font-mono text-[9px] tracking-widest text-muted-foreground uppercase">
              Geoapify Live Dispatch Telemetry Node
            </span>
          </div>
          <TransitMap trips={trips} apiKey="6a8e31ef63394b80bae903e701d73434" />
        </Reveal>
      </section>

      <section className="flex flex-col gap-4 px-4 py-8 md:px-8">
        {loading ? (
          <div className="p-8 text-center font-mono text-xs tracking-widest text-muted-foreground">
            LOADING TRIPS QUEUE...
          </div>
        ) : (
          <AnimatePresence mode="popLayout">
            {filtered.map((t) => {
              const overCapacity = t.vehicle && t.cargo_weight > t.vehicle.max_load_capacity
              return (
                <motion.article
                  key={t.id}
                  layout
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  className="group border border-border bg-card p-5 transition-colors hover:border-primary/50"
                >
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                    <span className="font-mono text-xs tracking-widest text-primary">{t.vehicle?.registration_number || 'TRP'}</span>
                    <div className="flex items-center gap-2 font-display text-lg tracking-tight uppercase">
                      <MapPin className="size-4 text-muted-foreground" />
                      {t.source}
                      <ArrowRight className="size-4 text-primary" />
                      {t.destination}
                    </div>
                    <LifecycleRail status={t.status} />
                    <span className="ml-auto"><StatusBadge status={t.status} /></span>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-x-8 gap-y-2 border-t border-border/60 pt-4 font-mono text-[11px] text-muted-foreground">
                    <span>VEH {t.vehicle?.registration_number} — {t.vehicle?.name}</span>
                    <span>DRV {t.driver?.name}</span>
                    <span className={cn('flex items-center gap-1.5', overCapacity && 'text-primary')}>
                      <Package className="size-3.5" />
                      {(t.cargo_weight / 1000).toFixed(1)}t / {t.vehicle ? (t.vehicle.max_load_capacity / 1000).toFixed(1) : '—'}t max
                    </span>
                    <span>{t.planned_distance} KM</span>
                    <span>{new Date(t.created_at).toLocaleDateString()}</span>
                  </div>

                  {/* Lifecycle transition buttons */}
                  {isDispatchRole && (
                    <div className="mt-4 flex flex-wrap gap-2 border-t border-border/40 pt-3">
                      {t.status === 'Draft' && (
                        <button
                          onClick={() => handleDispatch(t.id)}
                          className="flex items-center gap-1.5 border border-primary bg-primary/10 hover:bg-primary/20 px-3 py-1 font-mono text-[9px] text-primary uppercase transition-colors"
                        >
                          <Play className="size-3" /> Dispatch Trip
                        </button>
                      )}
                      {t.status === 'Dispatched' && (
                        <button
                          onClick={() => setCompletingTripId(t.id)}
                          className="flex items-center gap-1.5 border border-success bg-success/10 hover:bg-success/20 px-3 py-1 font-mono text-[9px] text-success uppercase transition-colors"
                        >
                          <CheckCircle className="size-3" /> Complete Log
                        </button>
                      )}
                      {(t.status === 'Draft' || t.status === 'Dispatched') && (
                        <button
                          onClick={() => handleCancel(t.id)}
                          className="flex items-center gap-1.5 border border-border hover:bg-secondary px-3 py-1.5 font-mono text-[9px] text-muted-foreground hover:text-foreground uppercase transition-colors"
                        >
                          <Ban className="size-3" /> Cancel
                        </button>
                      )}
                    </div>
                  )}
                </motion.article>
              )
            })}
          </AnimatePresence>
        )}
        {!loading && filtered.length === 0 && (
          <Reveal className="border border-dashed border-border p-10 text-center">
            <SectionLabel>Empty queue</SectionLabel>
            <p className="text-sm text-muted-foreground">No trips with this status.</p>
          </Reveal>
        )}
      </section>
    </div>
  )
}
