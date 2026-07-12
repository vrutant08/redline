'use client'

import { useMemo, useState } from 'react'
import { Search, Download, Gauge } from 'lucide-react'
import { PageHeader, Reveal, StatusBadge, SectionLabel } from '@/components/ui-blocks'
import { vehicles, csvDownload, type VehicleStatus } from '@/lib/data'
import { cn } from '@/lib/utils'

const STATUSES: (VehicleStatus | 'All')[] = ['All', 'Available', 'On Trip', 'In Shop', 'Retired']

export default function VehiclesPage() {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<VehicleStatus | 'All'>('All')

  const filtered = useMemo(
    () =>
      vehicles.filter(
        (v) =>
          (status === 'All' || v.status === status) &&
          (v.name.toLowerCase().includes(query.toLowerCase()) ||
            v.reg.toLowerCase().includes(query.toLowerCase())),
      ),
    [query, status],
  )

  const exportCsv = () =>
    csvDownload('vehicles.csv', [
      ['Registration', 'Name', 'Type', 'Capacity (kg)', 'Odometer (km)', 'Cost', 'Status', 'Region'],
      ...filtered.map((v) => [v.reg, v.name, v.type, v.capacityKg, v.odometerKm, v.acquisitionCost, v.status, v.region]),
    ])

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
        <button
          onClick={exportCsv}
          className="ml-auto flex items-center gap-2 border border-border px-3 py-2 font-mono text-[10px] tracking-widest text-muted-foreground uppercase transition-colors hover:border-primary/50 hover:text-foreground"
        >
          <Download className="size-3.5" /> CSV
        </button>
      </div>

      {/* Vehicle cards */}
      <section className="grid grid-cols-1 gap-4 px-4 py-8 sm:grid-cols-2 md:px-8 xl:grid-cols-3">
        {filtered.map((v, i) => (
          <Reveal key={v.id} delay={Math.min(i * 0.05, 0.3)}>
            <article className="group relative overflow-hidden border border-border bg-card p-5 transition-colors hover:border-primary/50">
              <div className="absolute top-0 left-0 h-0.5 w-0 bg-primary transition-all duration-500 group-hover:w-full" />
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.25em] text-primary">{v.reg}</p>
                  <h2 className="mt-1 font-display text-xl tracking-tight uppercase">{v.name}</h2>
                </div>
                <StatusBadge status={v.status} />
              </div>
              <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-border/60 pt-4">
                <div>
                  <dt className="font-mono text-[9px] tracking-widest text-muted-foreground uppercase">Capacity</dt>
                  <dd className="mt-1 font-mono text-sm">{(v.capacityKg / 1000).toFixed(1)}t</dd>
                </div>
                <div>
                  <dt className="font-mono text-[9px] tracking-widest text-muted-foreground uppercase">Odometer</dt>
                  <dd className="mt-1 flex items-center gap-1 font-mono text-sm">
                    <Gauge className="size-3 text-muted-foreground" />
                    {(v.odometerKm / 1000).toFixed(0)}k
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[9px] tracking-widest text-muted-foreground uppercase">Region</dt>
                  <dd className="mt-1 font-mono text-sm">{v.region}</dd>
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
    </div>
  )
}
