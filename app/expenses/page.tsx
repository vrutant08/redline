'use client'

import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Download, Fuel, Plus } from 'lucide-react'
import { PageHeader, Reveal, SectionLabel } from '@/components/ui-blocks'
import { fetchExpenses, fetchFuelLogs, fetchVehicles, csvDownload } from '@/lib/queries'
import { createExpense, createFuelLog } from '@/lib/actions'
import { useAuth } from '@/lib/supabase/auth-context'
import type { Expense, FuelLog, Vehicle } from '@/lib/types'
import { cn } from '@/lib/utils'

export default function ExpensesPage() {
  const { role } = useAuth()
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [fuelLogs, setFuelLogs] = useState<FuelLog[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [loading, setLoading] = useState(true)

  // Filter state
  const [catFilter, setCatFilter] = useState<'All' | 'Fuel' | 'Toll' | 'Maintenance' | 'Other'>('All')

  // Form states
  const [showAddLog, setShowAddLog] = useState<'fuel' | 'expense' | null>(null)
  
  // Fuel log form fields
  const [fuelVehicle, setFuelVehicle] = useState('')
  const [fuelLiters, setFuelLiters] = useState('')
  const [fuelCost, setFuelCost] = useState('')
  
  // Expense form fields
  const [expVehicle, setExpVehicle] = useState('')
  const [expType, setExpType] = useState<'toll' | 'maintenance' | 'other'>('toll')
  const [expAmount, setExpAmount] = useState('')
  const [expDesc, setExpDesc] = useState('')

  const [actionError, setActionError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const isFinancialRole = role === 'fleet_manager' || role === 'financial_analyst'
  const isDriverOrManager = role === 'fleet_manager' || role === 'driver'

  async function loadData() {
    setLoading(true)
    try {
      const [eData, fData, vData] = await Promise.all([
        fetchExpenses(),
        fetchFuelLogs(),
        fetchVehicles(),
      ])
      setExpenses(eData)
      setFuelLogs(fData)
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

  // Calculate stats
  const totalFuel = useMemo(() => fuelLogs.reduce((s, f) => s + Number(f.cost), 0), [fuelLogs])
  const totalLiters = useMemo(() => fuelLogs.reduce((s, f) => s + Number(f.liters), 0), [fuelLogs])
  const totalGeneral = useMemo(() => expenses.reduce((s, e) => s + Number(e.amount), 0), [expenses])

  // Category breakdown rollups
  const byCategory = useMemo(() => {
    let toll = 0
    let maint = 0
    let other = 0

    expenses.forEach((e) => {
      if (e.type === 'toll') toll += Number(e.amount)
      else if (e.type === 'maintenance') maint += Number(e.amount)
      else other += Number(e.amount)
    })

    const grand = totalFuel + toll + maint + other

    return [
      { name: 'Fuel', amt: totalFuel, pct: grand > 0 ? (totalFuel / grand) * 100 : 0 },
      { name: 'Toll', amt: toll, pct: grand > 0 ? (toll / grand) * 100 : 0 },
      { name: 'Maintenance', amt: maint, pct: grand > 0 ? (maint / grand) * 100 : 0 },
      { name: 'Other', amt: other, pct: grand > 0 ? (other / grand) * 100 : 0 },
    ]
  }, [expenses, totalFuel])

  // Normalize all ledger items for display
  const allLedgerItems = useMemo(() => {
    const items: {
      id: string
      date: string
      reg: string
      category: 'Fuel' | 'Toll' | 'Maintenance' | 'Other'
      description: string
      amount: number
    }[] = []

    // Map fuel logs
    fuelLogs.forEach((f) => {
      items.push({
        id: `f-${f.id}`,
        date: f.date,
        reg: f.vehicle?.registration_number ?? '—',
        category: 'Fuel',
        description: `Fuel Dispensation: ${f.liters}L`,
        amount: Number(f.cost),
      })
    })

    // Map general expenses
    expenses.forEach((e) => {
      let displayCat: 'Toll' | 'Maintenance' | 'Other' = 'Other'
      if (e.type === 'toll') displayCat = 'Toll'
      else if (e.type === 'maintenance') displayCat = 'Maintenance'

      items.push({
        id: `e-${e.id}`,
        date: e.date,
        reg: e.vehicle?.registration_number ?? '—',
        category: displayCat,
        description: e.description ?? `${displayCat} Expense`,
        amount: Number(e.amount),
      })
    })

    // Sort by date descending
    return items.sort((a, b) => b.date.localeCompare(a.date))
  }, [expenses, fuelLogs])

  const filteredLedger = useMemo(() => {
    return allLedgerItems.filter((item) => catFilter === 'All' || item.category === catFilter)
  }, [allLedgerItems, catFilter])

  const totalFiltered = useMemo(() => {
    return filteredLedger.reduce((s, i) => s + i.amount, 0)
  }, [filteredLedger])

  const exportCsv = () =>
    csvDownload('expenses.csv', [
      ['Date', 'Vehicle', 'Category', 'Description', 'Amount (€)'],
      ...filteredLedger.map((e) => [e.date, e.reg, e.category, e.description, e.amount]),
    ])

  async function handleAddFuel(e: React.FormEvent) {
    e.preventDefault()
    setActionError('')
    setSubmitting(true)
    try {
      await createFuelLog({
        vehicle_id: fuelVehicle,
        liters: Number(fuelLiters),
        cost: Number(fuelCost),
      })
      setShowAddLog(null)
      resetFuelForm()
      await loadData()
    } catch (err: any) {
      setActionError(err.message || 'Failed to log fuel')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleAddExpense(e: React.FormEvent) {
    e.preventDefault()
    setActionError('')
    setSubmitting(true)
    try {
      await createExpense({
        vehicle_id: expVehicle,
        type: expType,
        amount: Number(expAmount),
        description: expDesc,
      })
      setShowAddLog(null)
      resetExpenseForm()
      await loadData()
    } catch (err: any) {
      setActionError(err.message || 'Failed to log expense')
    } finally {
      setSubmitting(false)
    }
  }

  function resetFuelForm() {
    setFuelVehicle('')
    setFuelLiters('')
    setFuelCost('')
    setActionError('')
  }

  function resetExpenseForm() {
    setExpVehicle('')
    setExpType('toll')
    setExpAmount('')
    setExpDesc('')
    setActionError('')
  }

  return (
    <div>
      <PageHeader
        index="06"
        title="Cost Control"
        tags={['Fuel Logs', 'Roll-Ups', 'Financial']}
        description="Every liter and every euro logged per vehicle, rolled up automatically into operational cost and ROI calculations."
      />

      {/* Rollups */}
      <div className="grid grid-cols-1 gap-px border-b border-border bg-border sm:grid-cols-3">
        <div className="bg-background px-4 py-5 md:px-8">
          <p className="font-mono text-[10px] tracking-[0.25em] text-muted-foreground uppercase">Total logged spend</p>
          <p className="mt-2 font-display text-4xl">€{(totalFuel + totalGeneral).toLocaleString()}</p>
        </div>
        <div className="bg-background px-4 py-5 md:px-8">
          <p className="font-mono text-[10px] tracking-[0.25em] text-muted-foreground uppercase">Fuel spend</p>
          <p className="mt-2 font-display text-4xl">€{totalFuel.toLocaleString()}</p>
        </div>
        <div className="bg-background px-4 py-5 md:px-8">
          <p className="font-mono text-[10px] tracking-[0.25em] text-muted-foreground uppercase">Liters dispensed</p>
          <p className="mt-2 font-display text-4xl">{totalLiters} L</p>
        </div>
      </div>

      {/* Action Selectors */}
      <div className="flex flex-wrap gap-2 border-b border-border px-4 py-4 md:px-8">
        {isDriverOrManager && (
          <button
            onClick={() => {
              resetFuelForm()
              setShowAddLog(showAddLog === 'fuel' ? null : 'fuel')
            }}
            className="flex items-center gap-2 border border-primary bg-primary/10 hover:bg-primary/20 px-3 py-2 font-mono text-[10px] tracking-widest text-primary uppercase transition-colors"
          >
            <Fuel className="size-3.5" /> LOG FUEL
          </button>
        )}
        {isFinancialRole && (
          <button
            onClick={() => {
              resetExpenseForm()
              setShowAddLog(showAddLog === 'expense' ? null : 'expense')
            }}
            className="flex items-center gap-2 border border-primary bg-primary/10 hover:bg-primary/20 px-3 py-2 font-mono text-[10px] tracking-widest text-primary uppercase transition-colors"
          >
            <Plus className="size-3.5" /> ADD EXPENSE
          </button>
        )}
      </div>

      {/* Log Fuel Form */}
      {showAddLog === 'fuel' && (
        <Reveal className="border-b border-border bg-card/50 p-6 md:px-8">
          <SectionLabel>Log Fuel Dispensation</SectionLabel>
          <form onSubmit={handleAddFuel} className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
            <div>
              <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">Select Vehicle</label>
              <select
                required
                value={fuelVehicle}
                onChange={(e) => setFuelVehicle(e.target.value)}
                className="w-full border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
              >
                <option value="">-- Choose Unit --</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.registration_number} - {v.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">Liters</label>
              <input
                required
                type="number"
                step="0.01"
                value={fuelLiters}
                onChange={(e) => setFuelLiters(e.target.value)}
                placeholder="e.g. 150"
                className="w-full border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">Total Cost (€)</label>
              <input
                required
                type="number"
                step="0.01"
                value={fuelCost}
                onChange={(e) => setFuelCost(e.target.value)}
                placeholder="e.g. 245.50"
                className="w-full border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
              />
            </div>
            
            <div className="col-span-full flex items-center justify-between gap-4 mt-2">
              {actionError && <p className="font-mono text-xs text-primary">{actionError}</p>}
              <div className="ml-auto flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddLog(null)}
                  className="border border-border px-4 py-2 font-mono text-xs uppercase"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="border border-primary bg-primary px-4 py-2 font-mono text-xs text-primary-foreground uppercase disabled:opacity-50"
                >
                  {submitting ? 'Submitting...' : 'Log Fuel'}
                </button>
              </div>
            </div>
          </form>
        </Reveal>
      )}

      {/* Add Expense Form */}
      {showAddLog === 'expense' && (
        <Reveal className="border-b border-border bg-card/50 p-6 md:px-8">
          <SectionLabel>Record General Expense</SectionLabel>
          <form onSubmit={handleAddExpense} className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
            <div>
              <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">Select Vehicle</label>
              <select
                required
                value={expVehicle}
                onChange={(e) => setExpVehicle(e.target.value)}
                className="w-full border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
              >
                <option value="">-- Choose Unit --</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.registration_number} - {v.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">Expense Type</label>
              <select
                required
                value={expType}
                onChange={(e) => setExpType(e.target.value as any)}
                className="w-full border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
              >
                <option value="toll">Toll Corridor Fees</option>
                <option value="maintenance">Ad-Hoc Repair / Parts</option>
                <option value="other">Insurance / Permits / Misc</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">Amount (€)</label>
              <input
                required
                type="number"
                step="0.01"
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                placeholder="e.g. 75"
                className="w-full border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[9px] text-muted-foreground uppercase">Description</label>
              <input
                required
                value={expDesc}
                onChange={(e) => setExpDesc(e.target.value)}
                placeholder="A2 toll booths"
                className="w-full border border-input bg-secondary px-3 py-2 font-mono text-xs focus:outline-ring"
              />
            </div>

            <div className="col-span-full flex items-center justify-between gap-4 mt-2">
              {actionError && <p className="font-mono text-xs text-primary">{actionError}</p>}
              <div className="ml-auto flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddLog(null)}
                  className="border border-border px-4 py-2 font-mono text-xs uppercase"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="border border-primary bg-primary px-4 py-2 font-mono text-xs text-primary-foreground uppercase disabled:opacity-50"
                >
                  {submitting ? 'Submitting...' : 'Log Expense'}
                </button>
              </div>
            </div>
          </form>
        </Reveal>
      )}

      {loading ? (
        <div className="p-8 text-center font-mono text-xs tracking-widest text-muted-foreground">
          COMPUTING COSTS...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 px-4 py-8 md:px-8 lg:grid-cols-3">
          {/* Category breakdown */}
          <Reveal className="border border-border bg-card p-5 h-fit">
            <SectionLabel>Spend by category</SectionLabel>
            <ul className="mt-2 flex flex-col gap-4">
              {byCategory.map((c) => (
                <li key={c.name}>
                  <div className="flex justify-between font-mono text-[11px] uppercase">
                    <span>{c.name}</span>
                    <span className="text-muted-foreground">€{c.amt.toLocaleString()}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full bg-muted">
                    <motion.div
                      initial={{ width: 0 }}
                      whileInView={{ width: `${c.pct}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.9, ease: 'easeOut' }}
                      className="h-full bg-primary"
                    />
                  </div>
                </li>
              ))}
            </ul>
          </Reveal>

          {/* Ledger */}
          <Reveal delay={0.1} className="border border-border bg-card lg:col-span-2">
            <div className="flex flex-wrap items-center gap-2 border-b border-border p-4">
              {(['All', 'Fuel', 'Toll', 'Maintenance', 'Other'] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => setCatFilter(c)}
                  className={cn(
                    'border px-3 py-1.5 font-mono text-[10px] tracking-widest uppercase transition-colors',
                    catFilter === c
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border text-muted-foreground hover:border-primary/50 hover:text-foreground',
                  )}
                >
                  {c}
                </button>
              ))}
              <button
                onClick={exportCsv}
                className="ml-auto flex items-center gap-2 border border-border px-3 py-1.5 font-mono text-[10px] tracking-widest text-muted-foreground uppercase transition-colors hover:border-primary/50 hover:text-foreground"
              >
                <Download className="size-3.5" /> CSV
              </button>
            </div>
            <ul>
              {filteredLedger.map((e) => (
                <li key={e.id} className="flex flex-wrap items-center gap-x-5 gap-y-1 border-b border-border/50 px-5 py-3.5 last:border-0">
                  <span className="font-mono text-[10px] text-muted-foreground">{e.date}</span>
                  <span className="font-mono text-xs text-primary">{e.reg}</span>
                  <span className="border border-border px-2 py-0.5 font-mono text-[9px] tracking-widest uppercase">{e.category}</span>
                  <span className="text-sm text-muted-foreground">{e.description}</span>
                  <span className="ml-auto font-mono text-sm">€{e.amount.toLocaleString()}</span>
                </li>
              ))}
              {filteredLedger.length === 0 && (
                <li className="px-5 py-6 font-mono text-xs text-muted-foreground text-center">NO RECORDS FOUND</li>
              )}
            </ul>
            <div className="flex justify-between border-t border-border px-5 py-4">
              <span className="font-mono text-[10px] tracking-[0.25em] text-muted-foreground uppercase">Filtered total</span>
              <span className="font-display text-xl">€{totalFiltered.toLocaleString()}</span>
            </div>
          </Reveal>
        </div>
      )}
    </div>
  )
}
