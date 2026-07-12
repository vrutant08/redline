'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Download, ShieldAlert, Plus, Edit2 } from 'lucide-react'
import { PageHeader, Reveal, StatusBadge, SectionLabel } from '@/components/ui-blocks'
import { fetchDrivers, csvDownload } from '@/lib/queries'
import { createDriver, updateDriver } from '@/lib/actions'
import { useAuth } from '@/lib/supabase/auth-context'
import type { Driver, DriverStatus } from '@/lib/types'
import { cn } from '@/lib/utils'

function ScoreBar({ score }: { score: number }) {
  const color = score >= 85 ? 'bg-success' : score >= 70 ? 'bg-warning' : 'bg-primary'
  return (
    <div className="flex items-center gap-3">
      <div className="h-1.5 w-24 overflow-hidden bg-muted">
        <motion.div
          initial={{ width: 0 }}
          whileInView={{ width: `${score}%` }}
          viewport={{ once: true }}
          transition={{ duration: 1, ease: 'easeOut' }}
          className={cn('h-full', color)}
        />
      </div>
      <span className="font-mono text-xs">{score}</span>
    </div>
  )
}

export default function DriversPage() {
  const { role, profile } = useAuth()
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [sortBy, setSortBy] = useState<'name' | 'safetyScore' | 'tripsCompleted'>('safetyScore')
  const [loading, setLoading] = useState(true)

  // Form states
  const [showAddForm, setShowAddForm] = useState(false)
  const [showSelfRegForm, setShowSelfRegForm] = useState(false)
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null)
  
  const [name, setName] = useState('')
  const [licNum, setLicNum] = useState('')
  const [licCategory, setLicCategory] = useState('Class B')
  const [licExpiry, setLicExpiry] = useState('')
  const [contact, setContact] = useState('')
  const [safetyScore, setSafetyScore] = useState('100')
  const [status, setStatus] = useState<DriverStatus>('Available')

  const [actionError, setActionError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const isComplianceOfficer = role === 'fleet_manager' || role === 'safety_officer'

  async function loadDrivers() {
    setLoading(true)
    try {
      const data = await fetchDrivers()
      setDrivers(data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDrivers()
  }, [])

  const sorted = [...drivers].sort((a, b) => {
    if (sortBy === 'name') return a.name.localeCompare(b.name)
    if (sortBy === 'safetyScore') return b.safety_score - a.safety_score
    return 0 // Trips completed is calculated dynamically, defaults to sort order in DB for this view
  })

  const exportCsv = () =>
    csvDownload('drivers.csv', [
      ['Name', 'License No', 'License Expiry', 'Category', 'Safety Score', 'Status', 'Contact'],
      ...sorted.map((d) => [
        d.name,
        d.license_number,
        d.license_expiry_date,
        d.license_category ?? '',
        d.safety_score,
        d.status,
        d.contact_number ?? '',
      ]),
    ])

  const expiringSoon = (expiry: string) => {
    const exp = new Date(expiry)
    const threeMonths = new Date()
    threeMonths.setMonth(threeMonths.getMonth() + 3)
    return exp < threeMonths
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    setActionError('')
    setSubmitting(true)
    try {
      await createDriver({
        name,
        license_number: licNum,
        license_category: licCategory,
        license_expiry_date: licExpiry,
        contact_number: contact,
        safety_score: Number(safetyScore) || 100,
      })
      setShowAddForm(false)
      resetForm()
      await loadDrivers()
    } catch (err: any) {
      setActionError(err.message || 'Failed to add driver')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleSelfRegister(e: React.FormEvent) {
    e.preventDefault()
    setActionError('')
    setSubmitting(true)
    try {
      await createDriver({
        name: profile?.name || name || 'Driver',
        license_number: licNum,
        license_category: licCategory,
        license_expiry_date: licExpiry,
        contact_number: contact,
        safety_score: 100,
        user_id: profile?.id,
      })
      setShowSelfRegForm(false)
      resetForm()
      await loadDrivers()
    } catch (err: any) {
      setActionError(err.message || 'Failed to register roster profile')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault()
    if (!editingDriver) return
    setActionError('')
    setSubmitting(true)
    try {
      await updateDriver(editingDriver.id, {
        name,
        license_number: licNum,
        license_category: licCategory,
        license_expiry_date: licExpiry,
        contact_number: contact,
        safety_score: Number(safetyScore) || 100,
        status,
      })
      setEditingDriver(null)
      resetForm()
      await loadDrivers()
    } catch (err: any) {
      setActionError(err.message || 'Failed to update driver')
    } finally {
      setSubmitting(false)
    }
  }

  function resetForm() {
    setName('')
    setLicNum('')
    setLicCategory('Class B')
    setLicExpiry('')
    setContact('')
    setSafetyScore('100')
    setStatus('Available')
    setActionError('')
  }

  function startEdit(d: Driver) {
    setEditingDriver(d)
    setName(d.name)
    setLicNum(d.license_number)
    setLicCategory(d.license_category ?? 'Class B')
    setLicExpiry(d.license_expiry_date)
    setContact(d.contact_number ?? '')
    setSafetyScore(String(d.safety_score))
    setStatus(d.status)
    setShowAddForm(false)
  }

  return (
    <div>
      <PageHeader
        index="03"
        title="Driver Roster"
        tags={['Compliance', `${drivers.length} Drivers`, 'License Tracking']}
        description="License validity, safety scores, and duty status. Suspended drivers and expired licenses are structurally blocked from trip assignment."
      />

      <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-4 md:px-8">
        <label htmlFor="sort" className="font-mono text-[10px] tracking-[0.3em] text-muted-foreground uppercase">
          Sort by
        </label>
        <select
          id="sort"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          className="border border-input bg-secondary px-3 py-2 font-mono text-xs tracking-wider uppercase focus:outline-2 focus:outline-ring"
        >
          <option value="safetyScore">Safety Score</option>
          <option value="name">Name</option>
        </select>

        {isComplianceOfficer && (
          <button
            onClick={() => {
              resetForm()
              setEditingDriver(null)
              setShowSelfRegForm(false)
              setShowAddForm(!showAddForm)
            }}
            className="flex items-center gap-2 border border-primary bg-primary/10 hover:bg-primary/20 px-3 py-2 font-mono text-[10px] tracking-widest text-primary uppercase transition-colors"
          >
            <Plus className="size-3.5" /> ADD DRIVER
          </button>
        )}

        {role === 'driver' && !drivers.some((d) => d.user_id === profile?.id) && (
          <button
            onClick={() => {
              resetForm()
              setEditingDriver(null)
              setShowAddForm(false)
              setName(profile?.name || '')
              setShowSelfRegForm(!showSelfRegForm)
            }}
            className="flex items-center gap-2 border border-primary bg-primary/10 hover:bg-primary/20 px-3 py-2 font-mono text-[10px] tracking-widest text-primary uppercase transition-colors animate-pulse"
          >
            <Plus className="size-3.5" /> REGISTER YOURSELF AS DRIVER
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
      {(showAddForm || editingDriver || showSelfRegForm) && (
        <Reveal className="border-b border-border bg-card/50 p-6 md:px-8">
          <SectionLabel>
            {editingDriver
              ? `Edit driver: ${name}`
              : showSelfRegForm
                ? 'Register Yourself as Driver'
                : 'Register New Driver'}
          </SectionLabel>
          <form
            onSubmit={
              editingDriver
                ? handleUpdate
                : showSelfRegForm
                  ? handleSelfRegister
                  : handleAdd
            }
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4"
          >
            <div>
              <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">Full Name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Marcus Vale"
                disabled={showSelfRegForm}
                className="w-full border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring disabled:opacity-70 disabled:cursor-not-allowed"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">License Number</label>
              <input
                required
                value={licNum}
                onChange={(e) => setLicNum(e.target.value.toUpperCase())}
                placeholder="DL-1001"
                className="w-full border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">License Category</label>
              <select
                value={licCategory}
                onChange={(e) => setLicCategory(e.target.value)}
                className="w-full border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
              >
                <option value="Class A">Class A (Heavy Duty)</option>
                <option value="Class B">Class B (Standard Truck)</option>
                <option value="Class C">Class C (Vans/Passenger)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">Expiry Date</label>
              <input
                required
                type="date"
                value={licExpiry}
                onChange={(e) => setLicExpiry(e.target.value)}
                className="w-full border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">Contact Number</label>
              <input
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="555-0100"
                className="w-full border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
              />
            </div>
            {!showSelfRegForm && (
              <div>
                <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">Safety Score</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={safetyScore}
                  onChange={(e) => setSafetyScore(e.target.value)}
                  placeholder="100"
                  className="w-full border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
                />
              </div>
            )}
            {editingDriver && (
              <div>
                <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as DriverStatus)}
                  className="w-full border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
                >
                  <option value="Available">Available</option>
                  <option value="On Trip">On Trip</option>
                  <option value="Off Duty">Off Duty</option>
                  <option value="Suspended">Suspended</option>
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
                    setShowSelfRegForm(false)
                    setEditingDriver(null)
                    resetForm()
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
                  {submitting
                    ? 'Submitting...'
                    : editingDriver
                      ? 'Save Changes'
                      : showSelfRegForm
                        ? 'Initialize Profile'
                        : 'Register'}
                </button>
              </div>
            </div>
          </form>
        </Reveal>
      )}

      <section className="px-4 py-8 md:px-8">
        {loading ? (
          <div className="p-8 text-center font-mono text-xs tracking-widest text-muted-foreground">
            LOADING DRIVER MANIFEST...
          </div>
        ) : (
          <Reveal className="overflow-x-auto border border-border bg-card">
            <table className="w-full min-w-[720px] text-left">
              <thead>
                <tr className="border-b border-border">
                  {['Driver', 'License', 'Expiry', 'Safety Score', 'Status', 'Actions'].map((h) => (
                    <th key={h} className="px-5 py-3 font-mono text-[10px] font-normal tracking-[0.25em] text-muted-foreground uppercase">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sorted.map((d) => (
                  <tr key={d.id} className="border-b border-border/50 transition-colors last:border-0 hover:bg-accent/40 group">
                    <td className="px-5 py-4">
                      <p className="text-sm font-medium">{d.name}</p>
                      <p className="font-mono text-[10px] text-muted-foreground">{d.contact_number || 'No Phone'}</p>
                    </td>
                    <td className="px-5 py-4 font-mono text-xs text-muted-foreground">
                      {d.license_number} <span className="text-[10px] text-primary/80">({d.license_category})</span>
                    </td>
                    <td className="px-5 py-4">
                      <span className={cn('flex items-center gap-1.5 font-mono text-xs', expiringSoon(d.license_expiry_date) ? 'text-warning' : 'text-muted-foreground')}>
                        {expiringSoon(d.license_expiry_date) && <ShieldAlert className="size-3.5" />}
                        {d.license_expiry_date}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <ScoreBar score={d.safety_score} />
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={d.status} />
                    </td>
                    <td className="px-5 py-4">
                      {isComplianceOfficer ? (
                        <button
                          onClick={() => startEdit(d)}
                          title="Edit driver"
                          className="flex items-center gap-1 text-xs font-mono text-muted-foreground hover:text-primary transition-colors uppercase"
                        >
                          <Edit2 className="size-3" /> Edit
                        </button>
                      ) : (
                        <span className="font-mono text-[10px] text-muted-foreground/30">LOCKED</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Reveal>
        )}
      </section>
    </div>
  )
}
