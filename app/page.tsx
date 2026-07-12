'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, AlertTriangle } from 'lucide-react'
import { useAuth } from '@/lib/supabase/auth-context'
import { PageHeader, KpiCard, Reveal, SectionLabel, StatusBadge } from '@/components/ui-blocks'
import { TripsChart, FleetDonut, CostChart } from '@/components/dashboard/charts'
import { fetchFleetKpis, fetchTrips, fetchDrivers, fetchExpenses, fetchMaintenanceLogs } from '@/lib/queries'
import type { Trip, Driver } from '@/lib/types'

const TICKER_ITEMS = [
  'SYSTEM ONLINE — ACTIVE TRACKING PROTOCOL',
  'TELEMETRY SYNC COMPLETE',
  'COMPLIANCE ENGINE: ENFORCED SERVER-SIDE',
  'HACKATHON DEPLOYMENT NOMINAL',
]

function Ticker() {
  return (
    <div className="overflow-hidden border-b border-border bg-card py-2" aria-hidden="true">
      <div className="animate-marquee flex w-max gap-12">
        {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, i) => (
          <span key={i} className="flex items-center gap-3 font-mono text-[10px] tracking-[0.25em] text-muted-foreground whitespace-nowrap">
            <span className="size-1 bg-primary" />
            {item}
          </span>
        ))}
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const { role, profile } = useAuth()
  const [kpis, setKpis] = useState<any>(null)
  const [trips, setTrips] = useState<Trip[]>([])
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [tripsChartData, setTripsChartData] = useState<any[]>([])
  const [donutData, setDonutData] = useState<any[]>([])
  const [costChartData, setCostChartData] = useState<any[]>([])
  const [totalSpend, setTotalSpend] = useState<number>(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadData() {
      try {
        const [kpiData, tripsData, driversData, expensesData, maintData] = await Promise.all([
          fetchFleetKpis(),
          fetchTrips(),
          fetchDrivers(),
          fetchExpenses(),
          fetchMaintenanceLogs(),
        ])

        setKpis(kpiData)
        setTrips(tripsData)
        setDrivers(driversData)

        // 1. Calculate active/pending/in-shop donut data
        setDonutData([
          { name: 'Available', value: kpiData.available },
          { name: 'On Trip', value: kpiData.active },
          { name: 'In Shop', value: kpiData.inShop },
          { name: 'Retired', value: kpiData.retired },
        ])

        // 2. Format trips per day (last 7 days of activity)
        const dayMap: Record<string, number> = {}
        for (let i = 6; i >= 0; i--) {
          const d = new Date()
          d.setDate(d.getDate() - i)
          const dateStr = d.toISOString().split('T')[0].substring(5) // MM-DD
          dayMap[dateStr] = 0
        }
        tripsData.forEach((t) => {
          const dateStr = new Date(t.created_at).toISOString().split('T')[0].substring(5)
          if (dayMap[dateStr] !== undefined) {
            dayMap[dateStr]++
          }
        })
        setTripsChartData(Object.entries(dayMap).map(([day, trips]) => ({ day, trips })))

        // 3. Format weekly cost trend (fuel vs maintenance expenses)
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

        // Add expenses
        expensesData.forEach((e) => {
          const weekStr = `W${getWeekNumber(new Date(e.date))}`
          if (weeklyCosts[weekStr]) {
            if (e.type === 'maintenance') {
              weeklyCosts[weekStr].maintenance += Number(e.amount)
            } else {
              weeklyCosts[weekStr].fuel += Number(e.amount)
            }
          }
        })

        // Add maintenance costs
        maintData.forEach((m) => {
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

        const totalE = expensesData.reduce((s, e) => s + Number(e.amount), 0)
        const totalM = maintData.reduce((s, m) => s + Number(m.cost), 0)
        setTotalSpend(totalE + totalM)

      } catch (err) {
        console.error('Failed to load dashboard data:', err)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  if (loading || !kpis) {
    return (
      <div className="flex h-[50vh] items-center justify-center font-mono text-xs tracking-widest text-muted-foreground">
        REFRESHING METRICS...
      </div>
    )
  }

  const activeTrips = trips.filter((t) => t.status === 'Dispatched' || t.status === 'Draft')
  const licenseRisks = drivers.filter((d) => d.safety_score < 75 || d.status === 'Suspended')

  const showFinance = role === 'fleet_manager' || role === 'financial_analyst'
  const showSafety = role === 'fleet_manager' || role === 'safety_officer'

  return (
    <div>
      <Ticker />
      <PageHeader
        index="01"
        title="Operations"
        tags={['Live Console', profile?.name || 'User', 'Real-Time']}
        description={`Real-time view of fleet health and activity. Visible sections adapt to your role.`}
      />

      {/* KPI grid */}
      <section className="grid grid-cols-1 gap-4 px-4 py-8 sm:grid-cols-2 md:px-8 xl:grid-cols-4" aria-label="Key performance indicators">
        <KpiCard label="Fleet Utilization" value={kpis.utilization} suffix="%" sub={`${kpis.active} of ${kpis.operational} active`} delay={0} />
        <KpiCard label="Available Vehicles" value={kpis.available} sub={`${kpis.inShop} in shop`} delay={0.08} />
        <KpiCard label="Active Trips" value={kpis.activeTrips} sub={`${kpis.draftTrips} draft pending`} delay={0.16} />
        <KpiCard label="Drivers On Duty" value={kpis.onDuty} sub={`${kpis.licenseAlerts} license alerts`} alert={kpis.licenseAlerts > 0} delay={0.24} />
      </section>

      {/* Charts */}
      <section className="grid grid-cols-1 gap-4 px-4 pb-8 md:px-8 lg:grid-cols-5">
        <Reveal className="border border-border bg-card p-5 lg:col-span-3">
          <SectionLabel>Trips created — last 7 days</SectionLabel>
          <TripsChart data={tripsChartData} />
        </Reveal>
        <Reveal delay={0.1} className="border border-border bg-card p-5 lg:col-span-2">
          <SectionLabel>Fleet status</SectionLabel>
          <FleetDonut data={donutData} />
        </Reveal>
      </section>

      {showFinance && (
        <section className="px-4 pb-8 md:px-8">
          <Reveal className="border border-border bg-card p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <SectionLabel>Cost curve — fuel vs maintenance</SectionLabel>
              <p className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
                Total spend <span className="font-display text-base text-foreground">€{totalSpend.toLocaleString()}</span>
              </p>
            </div>
            <CostChart data={costChartData} />
          </Reveal>
        </section>
      )}

      {/* Live trips + compliance */}
      <section className="grid grid-cols-1 gap-4 px-4 pb-8 md:px-8 lg:grid-cols-2">
        <Reveal className="border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border p-5">
            <SectionLabel>Trip queue</SectionLabel>
            <Link href="/trips" className="group flex items-center gap-1 font-mono text-[10px] tracking-widest text-primary uppercase">
              All trips <ArrowUpRight className="size-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>
          <ul>
            {activeTrips.slice(0, 5).map((t) => (
              <li key={t.id} className="flex flex-wrap items-center gap-3 border-b border-border/50 px-5 py-3 last:border-0">
                <span className="font-mono text-xs text-primary">{t.vehicle?.registration_number || 'TRP'}</span>
                <span className="text-sm">{t.source} → {t.destination}</span>
                <span className="font-mono text-[10px] text-muted-foreground">
                  {t.vehicle?.name} / {t.driver?.name}
                </span>
                <span className="ml-auto"><StatusBadge status={t.status} /></span>
              </li>
            ))}
            {activeTrips.length === 0 && (
              <li className="px-5 py-6 font-mono text-xs text-muted-foreground">NO ACTIVE TRIPS IN QUEUE</li>
            )}
          </ul>
        </Reveal>

        {showSafety ? (
          <Reveal delay={0.1} className="border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border p-5">
              <SectionLabel>Compliance watchlist</SectionLabel>
              <AlertTriangle className="size-4 text-warning" />
            </div>
            <ul>
              {licenseRisks.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center gap-3 border-b border-border/50 px-5 py-3 last:border-0">
                  <span className="text-sm">{d.name}</span>
                  <span className="font-mono text-[10px] text-muted-foreground">SAFETY {d.safety_score}/100 · EXP {d.license_expiry_date}</span>
                  <span className="ml-auto"><StatusBadge status={d.status} /></span>
                </li>
              ))}
              {licenseRisks.length === 0 && (
                <li className="px-5 py-6 font-mono text-xs text-muted-foreground">NO COMPLIANCE RISKS DETECTED</li>
              )}
            </ul>
          </Reveal>
        ) : (
          <Reveal delay={0.1} className="flex flex-col items-start justify-center border border-border bg-card p-6">
            <p className="font-mono text-[10px] tracking-[0.3em] text-muted-foreground uppercase">Restricted section</p>
            <p className="mt-2 font-display text-2xl uppercase">
              Compliance data<span className="text-primary">.</span>
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Visible to Fleet Managers and Safety Officers only. Role-based access is enforced server-side.
            </p>
          </Reveal>
        )}
      </section>

      {/* Big footer statement */}
      <section className="overflow-hidden border-t border-border px-4 py-12 md:px-8">
        <Reveal>
          <p className="font-display text-[11vw] leading-[0.9] tracking-tight uppercase text-stroke select-none lg:text-8xl" aria-hidden="true">
            Zero conflicts
          </p>
          <p className="font-display text-[11vw] leading-[0.9] tracking-tight uppercase lg:text-8xl">
            Full visibility<span className="text-primary">.</span>
          </p>
          <p className="mt-6 max-w-md text-sm leading-relaxed text-muted-foreground">
            The business rules engine blocks double-bookings, expired licenses, and overloaded cargo before they ever hit the road.
          </p>
        </Reveal>
      </section>
    </div>
  )
}
