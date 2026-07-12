'use client'

import { useEffect, useMemo, useState } from 'react'
import { Search, Download, Gauge, Plus, Edit2, Trash } from 'lucide-react'
import { PageHeader, Reveal, StatusBadge, SectionLabel } from '@/components/ui-blocks'
import { fetchVehicles, csvDownload } from '@/lib/queries'
import { createVehicle, updateVehicle, deleteVehicle } from '@/lib/actions'
import { useAuth } from '@/lib/supabase/auth-context'
import type { Vehicle, VehicleStatus } from '@/lib/types'
import { cn } from '@/lib/utils'

const STATUSES: (VehicleStatus | 'All')[] = ['All', 'Available', 'On Trip', 'In Shop', 'Retired']

export default function VehiclesPage() {
  const { role } = useAuth()
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<VehicleStatus | 'All'>('All')
  const [loading, setLoading] = useState(true)

  // Form states
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null)
  
  const [regNum, setRegNum] = useState('')
  const [name, setName] = useState('')
  const [model, setModel] = useState('')
  const [type, setType] = useState('Truck')
  const [capacity, setCapacity] = useState('')
  const [odometer, setOdometer] = useState('')
  const [cost, setCost] = useState('')
  const [region, setRegion] = useState('North')
  const [vStatus, setVStatus] = useState<VehicleStatus>('Available')
  
  const [actionError, setActionError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const isManager = role === 'fleet_manager'

  async function loadVehicles() {
    setLoading(true)
    try {
      const data = await fetchVehicles()
      setVehicles(data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadVehicles()
  }, [])

  const filtered = useMemo(() => {
    return vehicles.filter(
      (v) =>
        (status === 'All' || v.status === status) &&
        (v.name.toLowerCase().includes(query.toLowerCase()) ||
          v.registration_number.toLowerCase().includes(query.toLowerCase())),
    )
  }, [vehicles, query, status])

  const exportCsv = () =>
    csvDownload('vehicles.csv', [
      ['Registration', 'Name', 'Model', 'Type', 'Capacity (kg)', 'Odometer (km)', 'Cost', 'Status', 'Region'],
      ...filtered.map((v) => [
        v.registration_number,
        v.name,
        v.model ?? '',
        v.type ?? '',
        v.max_load_capacity,
        v.odometer,
        v.acquisition_cost,
        v.status,
        v.region ?? '',
      ]),
    ])

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    setActionError('')
    setSubmitting(true)
    try {
      await createVehicle({
        registration_number: regNum,
        name,
        model,
        type,
        max_load_capacity: Number(capacity),
        odometer: Number(odometer) || 0,
        acquisition_cost: Number(cost) || 0,
        region,
      })
      setShowAddForm(false)
      resetForm()
      await loadVehicles()
    } catch (err: any) {
      setActionError(err.message || 'Failed to create vehicle')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault()
    if (!editingVehicle) return
    setActionError('')
    setSubmitting(true)
    try {
      await updateVehicle(editingVehicle.id, {
        name,
        model,
        type,
        max_load_capacity: Number(capacity),
        odometer: Number(odometer) || 0,
        acquisition_cost: Number(cost) || 0,
        region,
        status: vStatus,
      })
      setEditingVehicle(null)
      resetForm()
      await loadVehicles()
    } catch (err: any) {
      setActionError(err.message || 'Failed to update vehicle')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Are you sure you want to delete this vehicle?')) return
    try {
      await deleteVehicle(id)
      await loadVehicles()
    } catch (err: any) {
      alert(err.message || 'Failed to delete vehicle')
    }
  }

  function resetForm() {
    setRegNum('')
    setName('')
    setModel('')
    setType('Truck')
    setCapacity('')
    setOdometer('')
    setCost('')
    setRegion('North')
    setVStatus('Available')
    setActionError('')
  }

  function startEdit(v: Vehicle) {
    setEditingVehicle(v)
    setRegNum(v.registration_number)
    setName(v.name)
    setModel(v.model ?? '')
    setType(v.type ?? 'Truck')
    setCapacity(String(v.max_load_capacity))
    setOdometer(String(v.odometer))
    setCost(String(v.acquisition_cost))
    setRegion(v.region ?? 'North')
    setVStatus(v.status)
    setShowAddForm(false)
  }

  return (
    <div>
      <PageHeader
        index="02"
        title="Vehicle Registry"
        tags={['Fleet Assets', `${vehicles.length} Units`, 'CRUD']}
        description="Every unit in the fleet with capacity, odometer, and lifecycle status. Retired and in-shop vehicles are automatically excluded from dispatch."
      />

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-4 md:px-8">
        <div className="flex items-center gap-2 border border-input bg-secondary px-3 py-2">
          <Search className="size-4 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="SEARCH REG / MODEL"
            className="w-44 bg-transparent font-mono text-xs tracking-wider placeholder:text-muted-foreground/50 focus:outline-none"
            aria-label="Search vehicles"
          />
        </div>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Filter by status">
          {STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              className={cn(
                'border px-3 py-2 font-mono text-[10px] tracking-widest uppercase transition-colors',
                status === s
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border text-muted-foreground hover:border-primary/50 hover:text-foreground',
              )}
            >
              {s}
            </button>
          ))}
        </div>
        
        {isManager && (
          <button
            onClick={() => {
              resetForm()
              setEditingVehicle(null)
              setShowAddForm(!showAddForm)
            }}
            className="flex items-center gap-2 border border-primary bg-primary/10 hover:bg-primary/20 px-3 py-2 font-mono text-[10px] tracking-widest text-primary uppercase transition-colors"
          >
            <Plus className="size-3.5" /> ADD VEHICLE
          </button>
        )}

        <button
          onClick={exportCsv}
          className="ml-auto flex items-center gap-2 border border-border px-3 py-2 font-mono text-[10px] tracking-widest text-muted-foreground uppercase transition-colors hover:border-primary/50 hover:text-foreground"
        >
          <Download className="size-3.5" /> CSV
        </button>
      </div>

      {/* Form Section */}
      {(showAddForm || editingVehicle) && (
        <Reveal className="border-b border-border bg-card/50 p-6 md:px-8">
          <SectionLabel>{editingVehicle ? `Edit vehicle: ${regNum}` : 'Register New Vehicle'}</SectionLabel>
          <form onSubmit={editingVehicle ? handleUpdate : handleAdd} className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
            {!editingVehicle && (
              <div>
                <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">Registration Number</label>
                <input
                  required
                  value={regNum}
                  onChange={(e) => setRegNum(e.target.value.toUpperCase())}
                  placeholder="e.g. TRK-01"
                  className="w-full border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
                />
              </div>
            )}
            <div>
              <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">Vehicle Name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Volvo FH16"
                className="w-full border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">Model</label>
              <input
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="2026 Model"
                className="w-full border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
              >
                <option value="Truck">Truck</option>
                <option value="Van">Van</option>
                <option value="Trailer">Trailer</option>
                <option value="Bus">Bus</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">Max Capacity (kg)</label>
              <input
                required
                type="number"
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                placeholder="24000"
                className="w-full border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">Odometer (km)</label>
              <input
                type="number"
                value={odometer}
                onChange={(e) => setOdometer(e.target.value)}
                placeholder="0"
                className="w-full border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">Acquisition Cost (€)</label>
              <input
                type="number"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                placeholder="120000"
                className="w-full border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">Region</label>
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
              >
                <option value="North">North</option>
                <option value="South">South</option>
                <option value="East">East</option>
                <option value="West">West</option>
              </select>
            </div>
            {editingVehicle && (
              <div>
                <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">Status</label>
                <select
                  value={vStatus}
                  onChange={(e) => setVStatus(e.target.value as VehicleStatus)}
                  className="w-full border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
                >
                  <option value="Available">Available</option>
                  <option value="On Trip">On Trip</option>
                  <option value="In Shop">In Shop</option>
                  <option value="Retired">Retired</option>
                </select>
              </div>
            )}
            
            <div className="col-span-full flex items-center justify-between gap-4 mt-2">
              {actionError && <p className="font-mono text-xs text-primary">{actionError}</p>}
              <div className="ml-auto flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm(false)
                    setEditingVehicle(null)
                  }}
                  className="border border-border px-4 py-2 font-mono text-xs uppercase"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="border border-primary bg-primary px-4 py-2 font-mono text-xs text-primary-foreground uppercase disabled:opacity-50"
                >
                  {submitting ? 'Submitting...' : editingVehicle ? 'Save Changes' : 'Register'}
                </button>
              </div>
            </div>
          </form>
        </Reveal>
      )}

      {loading ? (
        <div className="p-8 text-center font-mono text-xs tracking-widest text-muted-foreground">
          LOADING REGISTRY DATA...
        </div>
      ) : (
        /* Vehicle cards */
        <section className="grid grid-cols-1 gap-4 px-4 py-8 sm:grid-cols-2 md:px-8 xl:grid-cols-3">
          {filtered.map((v, i) => (
            <Reveal key={v.id} delay={Math.min(i * 0.05, 0.3)}>
              <article className="group relative overflow-hidden border border-border bg-card p-5 transition-colors hover:border-primary/50">
                <div className="absolute top-0 left-0 h-0.5 w-0 bg-primary transition-all duration-500 group-hover:w-full" />
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-[10px] tracking-[0.25em] text-primary">{v.registration_number}</p>
                    <h2 className="mt-1 font-display text-xl tracking-tight uppercase">{v.name}</h2>
                    {v.model && <p className="font-mono text-[9px] text-muted-foreground">{v.model}</p>}
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <StatusBadge status={v.status} />
                    {isManager && (
                      <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => startEdit(v)}
                          title="Edit vehicle"
                          className="hover:text-primary transition-colors text-muted-foreground"
                        >
                          <Edit2 className="size-3" />
                        </button>
                        <button
                          onClick={() => handleDelete(v.id)}
                          title="Delete vehicle"
                          className="hover:text-primary transition-colors text-muted-foreground"
                        >
                          <Trash className="size-3" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-border/60 pt-4">
                  <div>
                    <dt className="font-mono text-[9px] tracking-widest text-muted-foreground uppercase">Capacity</dt>
                    <dd className="mt-1 font-mono text-sm">{(v.max_load_capacity / 1000).toFixed(1)}t</dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[9px] tracking-widest text-muted-foreground uppercase">Odometer</dt>
                    <dd className="mt-1 flex items-center gap-1 font-mono text-sm">
                      <Gauge className="size-3 text-muted-foreground" />
                      {(v.odometer / 1000).toFixed(0)}k
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[9px] tracking-widest text-muted-foreground uppercase">Region</dt>
                    <dd className="mt-1 font-mono text-sm">{v.region ?? '—'}</dd>
                  </div>
                </dl>
              </article>
            </Reveal>
          ))}
          {filtered.length === 0 && (
            <div className="col-span-full border border-dashed border-border p-10 text-center">
              <SectionLabel>No matches</SectionLabel>
              <p className="text-sm text-muted-foreground">No vehicles match the current filter.</p>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
