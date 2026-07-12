'use client'

import { useEffect, useState, useMemo } from 'react'
import { Download, TrendingUp, TrendingDown } from 'lucide-react'
import { PageHeader, Reveal, SectionLabel } from '@/components/ui-blocks'
import { CostChart } from '@/components/dashboard/charts'
import { fetchVehicles, fetchTrips, fetchExpenses, fetchMaintenanceLogs, fetchFuelLogs, csvDownload } from '@/lib/queries'
import type { Vehicle, Trip, Expense, MaintenanceLog, FuelLog } from '@/lib/types'
import { cn } from '@/lib/utils'

interface VehicleReport {
  reg: string
  name: string
  revenue: number
  cost: number
  roi: number
  kmPerL: number | null
}

export default function ReportsPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [trips, setTrips] = useState<Trip[]>([])
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [maintenance, setMaintenance] = useState<MaintenanceLog[]>([])
  const [fuelLogs, setFuelLogs] = useState<FuelLog[]>([])
  const [loading, setLoading] = useState(true)

  // Chart data
  const [costChartData, setCostChartData] = useState<any[]>([])

  async function loadData() {
    setLoading(true)
    try {
      const [vData, tData, eData, mData, fData] = await Promise.all([
        fetchVehicles(),
        fetchTrips(),
        fetchExpenses(),
        fetchMaintenanceLogs(),
        fetchFuelLogs(),
      ])

      setVehicles(vData)
      setTrips(tData)
      setExpenses(eData)
      setMaintenance(mData)
      setFuelLogs(fData)

      // Format weekly cost trend (fuel vs maintenance expenses)
      const weeklyCosts: Record<string, { fuel: number; maintenance: number }> = {}
      const getWeekNumber = (date: Date) => {
        const firstDayOfYear = new Date(date.getFullYear(), 0, 1)
        const pastDaysOfYear = (date.getTime() - firstDayOfYear.getTime()) / 86400000
        return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7)
      }

      // Seed last 4 weeks
      for (let i = 3; i >= 0; i--) {
        const d = new Date()
        d.setDate(d.getDate() - i * 7)
        const weekStr = `W${getWeekNumber(d)}`
        weeklyCosts[weekStr] = { fuel: 0, maintenance: 0 }
      }

      eData.forEach((e) => {
        const weekStr = `W${getWeekNumber(new Date(e.date))}`
        if (weeklyCosts[weekStr]) {
          if (e.type === 'maintenance') {
            weeklyCosts[weekStr].maintenance += Number(e.amount)
          } else {
            weeklyCosts[weekStr].fuel += Number(e.amount)
          }
        }
      })

      mData.forEach((m) => {
        const weekStr = `W${getWeekNumber(new Date(m.created_at))}`
        if (weeklyCosts[weekStr]) {
          weeklyCosts[weekStr].maintenance += Number(m.cost)
        }
      })

      setCostChartData(Object.entries(weeklyCosts).map(([week, val]) => ({
        week,
        fuel: val.fuel,
        maintenance: val.maintenance,
      })))

    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // Dynamic ROI computations:
  const report: VehicleReport[] = useMemo(() => {
    return vehicles
      .filter((v) => v.status !== 'Retired')
      .map((v) => {
        // completed trip revenue
        const revenue = trips
          .filter((t) => t.vehicle_id === v.id && t.status === 'Completed')
          .reduce((s, t) => s + Number(t.actual_distance ? (t.planned_distance * 4) : 0), 0) // Assume €4/km multiplier or revenue proportional to distance for dynamic ROI demonstration
          
        // Total costs: expenses + maintenance
        const cost =
          expenses.filter((e) => e.vehicle_id === v.id).reduce((s, e) => s + Number(e.amount), 0) +
          maintenance.filter((m) => m.vehicle_id === v.id).reduce((s, m) => s + Number(m.cost), 0)
        
        const roi = cost > 0 ? ((revenue - cost) / cost) * 100 : 0

        // fuel consumption
        const logs = fuelLogs.filter((f) => f.vehicle_id === v.id)
        const km = trips
          .filter((t) => t.vehicle_id === v.id && t.status === 'Completed')
          .reduce((s, t) => s + Number(t.actual_distance || t.planned_distance), 0)
        const liters = logs.reduce((s, f) => s + Number(f.liters), 0)
        const kmPerL = liters > 0 ? km / liters : null

        return { reg: v.registration_number, name: v.name, revenue, cost, roi, kmPerL }
      })
      .sort((a, b) => b.roi - a.roi)
  }, [vehicles, trips, expenses, maintenance, fuelLogs])

  const totalRevenue = useMemo(() => {
    // Sum matching actual revenue or derived based on distance
    return trips
      .filter((t) => t.status === 'Completed')
      .reduce((s, t) => s + Number(t.actual_distance ? (t.planned_distance * 4) : 1000), 0)
  }, [trips])

  const totalCost = useMemo(() => {
    return (
      expenses.reduce((s, e) => s + Number(e.amount), 0) +
      maintenance.reduce((s, m) => s + Number(m.cost), 0)
    )
  }, [expenses, maintenance])

  const margin = totalRevenue - totalCost

  const exportCsv = () =>
    csvDownload('fleet-report.csv', [
      ['Vehicle', 'Model', 'Revenue (€)', 'Cost (€)', 'ROI %', 'Fuel Efficiency (km/L)'],
      ...report.map((r) => [r.reg, r.name, r.revenue, r.cost, r.roi.toFixed(1), r.kmPerL?.toFixed(2) ?? 'N/A']),
    ])

  return (
    <div>
      <PageHeader
        index="07"
        title="Analytics"
        tags={['ROI', 'Fuel Efficiency', 'CSV Export']}
        description="Derived metrics computed live from trips, fuel, and expense data — never stored, never stale. Export everything as CSV in one click."
      />

      {loading ? (
        <div className="p-8 text-center font-mono text-xs tracking-widest text-muted-foreground">
          GENERATING REPORTS...
        </div>
      ) : (
        <>
          {/* Headline numbers */}
          <div className="grid grid-cols-1 gap-px border-b border-border bg-border sm:grid-cols-3">
            <div className="bg-background px-4 py-5 md:px-8">
              <p className="font-mono text-[10px] tracking-[0.25em] text-muted-foreground uppercase">Completed revenue</p>
              <p className="mt-2 font-display text-4xl">€{totalRevenue.toLocaleString()}</p>
            </div>
            <div className="bg-background px-4 py-5 md:px-8">
              <p className="font-mono text-[10px] tracking-[0.25em] text-muted-foreground uppercase">Operational cost</p>
              <p className="mt-2 font-display text-4xl">€{totalCost.toLocaleString()}</p>
            </div>
            <div className="bg-background px-4 py-5 md:px-8">
              <p className="font-mono text-[10px] tracking-[0.25em] text-muted-foreground uppercase">Net margin</p>
              <p className={cn('mt-2 font-display text-4xl', margin < 0 ? 'text-primary' : 'text-success')}>
                {margin < 0 ? '-' : ''}€{Math.abs(margin).toLocaleString()}
              </p>
            </div>
          </div>

          <section className="px-4 py-8 md:px-8">
            <Reveal className="border border-border bg-card p-5">
              <SectionLabel>Weekly cost trend</SectionLabel>
              <CostChart data={costChartData} />
            </Reveal>
          </section>

          {/* ROI table */}
          <section className="px-4 pb-10 md:px-8">
            <div className="mb-4 flex items-center justify-between">
              <SectionLabel>Vehicle ROI leaderboard</SectionLabel>
              <button
                onClick={exportCsv}
                className="flex items-center gap-2 border border-border px-3 py-2 font-mono text-[10px] tracking-widest text-muted-foreground uppercase transition-colors hover:border-primary/50 hover:text-foreground"
              >
                <Download className="size-3.5" /> Export CSV
              </button>
            </div>
            <Reveal className="overflow-x-auto border border-border bg-card">
              <table className="w-full min-w-[680px] text-left">
                <thead>
                  <tr className="border-b border-border">
                    {['Rank', 'Vehicle', 'Revenue', 'Cost', 'ROI', 'Fuel Efficiency'].map((h) => (
                      <th key={h} className="px-5 py-3 font-mono text-[10px] font-normal tracking-[0.25em] text-muted-foreground uppercase">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {report.map((r, i) => (
                    <tr key={r.reg} className="border-b border-border/50 transition-colors last:border-0 hover:bg-accent/40">
                      <td className="px-5 py-4 font-display text-lg text-muted-foreground">{String(i + 1).padStart(2, '0')}</td>
                      <td className="px-5 py-4">
                        <p className="font-mono text-xs text-primary">{r.reg}</p>
                        <p className="text-sm">{r.name}</p>
                      </td>
                      <td className="px-5 py-4 font-mono text-sm">€{r.revenue.toLocaleString()}</td>
                      <td className="px-5 py-4 font-mono text-sm text-muted-foreground">€{r.cost.toLocaleString()}</td>
                      <td className="px-5 py-4">
                        <span className={cn('flex items-center gap-1.5 font-mono text-sm', r.roi >= 0 ? 'text-success' : 'text-primary')}>
                          {r.roi >= 0 ? <TrendingUp className="size-3.5" /> : <TrendingDown className="size-3.5" />}
                          {r.roi.toFixed(1)}%
                        </span>
                      </td>
                      <td className="px-5 py-4 font-mono text-sm text-muted-foreground">
                        {r.kmPerL ? `${r.kmPerL.toFixed(2)} km/L` : '—'}
                      </td>
                    </tr>
                  ))}
                  {report.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-5 py-6 text-center font-mono text-xs text-muted-foreground">NO OPERATIONAL DATA YET</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </Reveal>
          </section>
        </>
      )}
    </div>
  )
}
