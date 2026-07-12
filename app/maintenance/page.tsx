'use client'

import { useEffect, useState } from 'react'
import { Wrench, CircleCheck, CircleDot, Plus } from 'lucide-react'
import { PageHeader, Reveal, StatusBadge, SectionLabel, CountUp } from '@/components/ui-blocks'
import { fetchMaintenanceLogs, fetchVehicles } from '@/lib/queries'
import { createMaintenanceLog, closeMaintenanceLog } from '@/lib/actions'
import { useAuth } from '@/lib/supabase/auth-context'
import type { MaintenanceLog, Vehicle } from '@/lib/types'
import { cn } from '@/lib/utils'

export default function MaintenancePage() {
  const { role } = useAuth()
  const [logs, setLogs] = useState<MaintenanceLog[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [loading, setLoading] = useState(true)

  // Form states
  const [showAddForm, setShowAddForm] = useState(false)
  const [selectedVehicle, setSelectedVehicle] = useState('')
  const [description, setDescription] = useState('')
  const [cost, setCost] = useState('')
  const [actionError, setActionError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const isManager = role === 'fleet_manager'

  async function loadData() {
    setLoading(true)
    try {
      const [lData, vData] = await Promise.all([
        fetchMaintenanceLogs(),
        fetchVehicles(),
      ])
      setLogs(lData)
      setVehicles(vData)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const open = logs.filter((m) => m.status === 'Active')
  const totalCost = logs.reduce((s, m) => s + Number(m.cost), 0)

  // Vehicles that can go to shop (not retired)
  const activeVehicles = vehicles.filter((v) => v.status !== 'Retired')

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    setActionError('')
    setSubmitting(true)
    try {
      await createMaintenanceLog({
        vehicle_id: selectedVehicle,
        description,
        cost: Number(cost) || 0,
      })
      setShowAddForm(false)
      resetForm()
      await loadData()
    } catch (err: any) {
      setActionError(err.message || 'Failed to open work order')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleClose(id: string) {
    try {
      await closeMaintenanceLog(id)
      await loadData()
    } catch (err: any) {
      alert(err.message || 'Failed to close order')
    }
  }

  function resetForm() {
    setSelectedVehicle('')
    setDescription('')
    setCost('')
    setActionError('')
  }

  return (
    <div>
      <PageHeader
        index="05"
        title="Maintenance Bay"
        tags={['Workflow', `${open.length} Open`, 'Auto Status']}
        description="Opening a record moves the vehicle to In Shop automatically. Closing it returns the unit to Available — unless it has been retired."
      />

      {/* Summary strip */}
      <div className="grid grid-cols-1 gap-px border-b border-border bg-border sm:grid-cols-3">
        <div className="bg-background px-4 py-5 md:px-8">
          <p className="font-mono text-[10px] tracking-[0.25em] text-muted-foreground uppercase">Open work orders</p>
          <p className="mt-2 font-display text-4xl">{open.length}</p>
        </div>
        <div className="bg-background px-4 py-5 md:px-8">
          <p className="font-mono text-[10px] tracking-[0.25em] text-muted-foreground uppercase">Closed this quarter</p>
          <p className="mt-2 font-display text-4xl">{logs.length - open.length}</p>
        </div>
        <div className="bg-background px-4 py-5 md:px-8">
          <p className="font-mono text-[10px] tracking-[0.25em] text-muted-foreground uppercase">Maintenance spend</p>
          <p className="mt-2 font-display text-4xl">€{totalCost.toLocaleString()}</p>
        </div>
      </div>

      {/* Add order controls */}
      {isManager && (
        <div className="border-b border-border px-4 py-4 md:px-8">
          <button
            onClick={() => {
              resetForm()
              setShowAddForm(!showAddForm)
            }}
            className="flex items-center gap-2 border border-primary bg-primary/10 hover:bg-primary/20 px-3 py-2 font-mono text-[10px] tracking-widest text-primary uppercase transition-colors"
          >
            <Plus className="size-3.5" /> OPEN WORK ORDER
          </button>
        </div>
      )}

      {/* Open Order Form */}
      {showAddForm && (
        <Reveal className="border-b border-border bg-card/50 p-6 md:px-8">
          <SectionLabel>Open Maintenance Order</SectionLabel>
          <form onSubmit={handleAdd} className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
            <div>
              <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">Select Vehicle</label>
              <select
                required
                value={selectedVehicle}
                onChange={(e) => setSelectedVehicle(e.target.value)}
                className="w-full border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
              >
                <option value="">-- Choose Unit --</option>
                {activeVehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.registration_number} - {v.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">Description</label>
              <input
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Front brake pads replacement"
                className="w-full border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">Cost (€)</label>
              <input
                required
                type="number"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                placeholder="e.g. 450"
                className="w-full border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
              />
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
                  {submitting ? 'Submitting...' : 'Open Order'}
                </button>
              </div>
            </div>
          </form>
        </Reveal>
      )}

      {/* Timeline */}
      <section className="px-4 py-10 md:px-8">
        <SectionLabel>Work order timeline</SectionLabel>
        {loading ? (
          <div className="p-8 text-center font-mono text-xs tracking-widest text-muted-foreground">
            LOADING TIMELINE...
          </div>
        ) : (
          <ol className="relative ml-2 border-l border-border">
            {logs.map((m, i) => {
              const isOpen = m.status === 'Active'
              return (
                <Reveal key={m.id} delay={Math.min(i * 0.07, 0.35)}>
                  <li className="relative pb-8 pl-8 last:pb-0">
                    <span
                      className={cn(
                        'absolute top-1 -left-[9px] flex size-4.5 items-center justify-center rounded-full border bg-background',
                        isOpen ? 'border-warning text-warning' : 'border-success text-success',
                      )}
                    >
                      {isOpen ? <CircleDot className="size-3 animate-pulse-dot" /> : <CircleCheck className="size-3" />}
                    </span>
                    <article className="group border border-border bg-card p-5 transition-colors hover:border-primary/50">
                      <div className="flex flex-wrap items-center gap-3">
                        <Wrench className="size-4 text-muted-foreground" />
                        <h2 className="font-display text-lg tracking-tight uppercase">{m.vehicle?.name}</h2>
                        <span className="font-mono text-xs text-primary">{m.vehicle?.registration_number}</span>
                        <span className="ml-auto"><StatusBadge status={m.status === 'Active' ? 'Open' : 'Closed'} /></span>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{m.description}</p>
                      <div className="mt-4 flex flex-wrap gap-x-8 gap-y-2 border-t border-border/60 pt-3 font-mono text-[11px] text-muted-foreground">
                        <span>OPENED {new Date(m.created_at).toLocaleDateString()}</span>
                        <span>{m.closed_at ? `CLOSED ${new Date(m.closed_at).toLocaleDateString()}` : 'IN PROGRESS'}</span>
                        <span className="text-foreground">€{Number(m.cost).toLocaleString()}</span>
                      </div>

                      {/* Close button action */}
                      {isManager && isOpen && (
                        <div className="mt-3 flex justify-end border-t border-border/40 pt-3">
                          <button
                            onClick={() => handleClose(m.id)}
                            className="border border-success bg-success/10 hover:bg-success/20 px-3 py-1 font-mono text-[9px] text-success uppercase transition-colors"
                          >
                            Close Order
                          </button>
                        </div>
                      )}
                    </article>
                  </li>
                </Reveal>
              )
            })}
          </ol>
        )}
      </section>
    </div>
  )
}
