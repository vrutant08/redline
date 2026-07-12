'use client'

import { useEffect, useState, useRef } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { ShieldAlert, Terminal as TerminalIcon, Cpu, Activity, Database, Radio, ArrowRight } from 'lucide-react'
import { Intro } from '@/components/shell/intro'
import { cn } from '@/lib/utils'

const TELEMETRY_POOL = [
  'TELEMETRY: Pinging vehicle VAN-05 ... OK (latency 14ms)',
  'SYS-MONITOR: Driver Sam Okafor license checked ... VALID',
  'ROUTE-ENGINE: Dispatch proposal generated for Cargo-450kg',
  'DATABASE: Seed sync complete, RLS policies synchronized',
  'SYS-MONITOR: Safety Score watchdogs active',
  'TELEMETRY: Pinging vehicle TRK-01 ... OK (latency 18ms)',
  'COST-ENGINE: Fuel logs aggregation complete',
  'SYS-MONITOR: Alert: Sam Okafor safety rating is 72/100',
  'RULES-ENGINE: Cargo weight verified vs maximum load capacity ... PASSED',
  'TELEMETRY: Pinging vehicle VAN-06 ... OK (latency 12ms)',
  'SYS-MONITOR: Driver PRIYA NAIR duty status changed: Available',
  'SYS-MONITOR: Maintenance log closed for vehicle TRK-02',
  'SYS-MONITOR: Alert: DriverSam Okafor license expiring in 3 months',
  'TELEMETRY: System nominal. Fleet utilization at 25%',
]

function Ticker() {
  const tickerItems = [
    'REDLINE PUBLIC GATEWAY',
    'HOST: SECURE',
    'TELEMETRY NODE: ACTIVE',
    'LOGISTICS DISPATCH SECURED',
    'ZERO DOUBLE-BOOKINGS ENFORCED',
  ]

  return (
    <div className="overflow-hidden border-b border-border/30 bg-card/40 py-2.5" aria-hidden="true">
      <div className="animate-marquee flex w-max gap-12">
        {[...tickerItems, ...tickerItems, ...tickerItems].map((item, i) => (
          <span key={i} className="flex items-center gap-3 font-mono text-[9px] tracking-[0.3em] text-muted-foreground/60 whitespace-nowrap">
            <span className="size-1.5 rounded-full bg-primary/70 animate-pulse" />
            {item}
          </span>
        ))}
      </div>
    </div>
  )
}

export default function LandingPage() {
  const [loadingIntro, setLoadingIntro] = useState(true)
  const [logs, setLogs] = useState<string[]>([
    'INITIALIZING SECURE PROTOCOL...',
    'CONNECTING TO CENTRAL TELEMETRY CORE...',
    'SYS-MONITOR: RLS rules applied to tables.',
  ])
  const terminalEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoadingIntro(false)
    }, 4000)
    return () => clearTimeout(timer)
  }, [])

  // Telemetry log simulator
  useEffect(() => {
    if (loadingIntro) return

    const interval = setInterval(() => {
      const randomLog = TELEMETRY_POOL[Math.floor(Math.random() * TELEMETRY_POOL.length)]
      const timestamp = new Date().toLocaleTimeString()
      setLogs((prev) => [...prev.slice(-12), `[${timestamp}] ${randomLog}`])
    }, 1800)

    return () => clearInterval(interval)
  }, [loadingIntro])

  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [logs])

  if (loadingIntro) {
    return <Intro />
  }

  return (
    <div className="min-h-svh bg-background text-foreground font-sans relative overflow-hidden flex flex-col">
      {/* Visual neon background grids */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              'linear-gradient(to right, oklch(0.55 0.22 28) 1px, transparent 1px), linear-gradient(to bottom, oklch(0.55 0.22 28) 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.015]"
          style={{
            backgroundImage:
              'linear-gradient(to right, oklch(0.55 0.22 28) 1px, transparent 1px), linear-gradient(to bottom, oklch(0.55 0.22 28) 1px, transparent 1px)',
            backgroundSize: '120px 120px',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 60% 40% at 50% 100%, oklch(0.35 0.16 27 / 15%), transparent 80%)',
          }}
        />
      </div>

      <Ticker />

      {/* Header */}
      <header className="relative z-10 border-b border-border/30 bg-background/50 backdrop-blur-md px-6 py-4 flex items-center justify-between md:px-12">
        <div className="group">
          <span className="font-display text-xl tracking-tight text-foreground select-none">
            REDLINE<span className="text-primary">.</span>
          </span>
          <p className="font-mono text-[8px] tracking-[0.4em] text-muted-foreground/60">
            FLEET CORE SYSTEM
          </p>
        </div>
        <div className="flex items-center gap-6 font-mono text-[10px] tracking-widest text-muted-foreground/80 uppercase">
          <span className="hidden sm:inline-flex items-center gap-2">
            <span className="size-2 rounded-full bg-success animate-pulse" />
            TELEMETRY LINK: NOMINAL
          </span>
          <Link
            href="/login"
            className="border border-border/80 hover:border-primary/80 hover:text-primary px-4 py-2 text-[9px] tracking-[0.2em] uppercase transition-colors bg-secondary/20"
          >
            ENTER SYSTEM
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 relative z-10 max-w-7xl mx-auto w-full px-6 py-8 md:px-12 flex flex-col justify-center gap-12 lg:grid lg:grid-cols-12 lg:items-center">
        
        {/* Left column: Hook/Callout */}
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="lg:col-span-6 flex flex-col gap-6"
        >
          <div className="inline-flex items-center gap-2 border border-primary/20 bg-primary/5 px-3 py-1 w-fit font-mono text-[9px] tracking-widest text-primary uppercase">
            <Radio className="size-3 animate-pulse" /> Live Dispatch Console Gateway
          </div>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl leading-[0.9] tracking-tight uppercase">
            Intelligent <br />
            Fleet Operations<span className="text-primary">.</span>
          </h1>
          <p className="text-sm md:text-base text-muted-foreground leading-relaxed max-w-xl">
            REDLINE is a military-grade fleet management console designed to orchestrate heavy logistics. 
            Automated guardrails enforce vehicle load-limits, license validation, and double-booking blocks server-side in real-time.
          </p>

          <div className="flex flex-wrap gap-4 mt-2">
            <Link
              href="/login"
              className="group flex items-center gap-2 border border-primary bg-primary hover:bg-primary/95 text-primary-foreground px-6 py-3.5 font-mono text-xs tracking-widest uppercase transition-colors"
            >
              ACCESS SECURE TERMINAL 
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </motion.div>

        {/* Right column: Interactive Telemetry Feed & Stats */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2, ease: 'easeOut' }}
          className="lg:col-span-6 flex flex-col gap-6"
        >
          {/* Simulated Terminal */}
          <div className="border border-border/40 bg-card/60 backdrop-blur-md flex flex-col overflow-hidden w-full h-[240px] md:h-[280px]">
            <div className="border-b border-border/30 px-4 py-2.5 flex items-center gap-2 bg-secondary/30">
              <TerminalIcon className="size-3.5 text-primary" />
              <span className="font-mono text-[9px] tracking-widest text-muted-foreground uppercase">
                SECURE TELEMETRY FEED (SIMULATED)
              </span>
              <div className="ml-auto flex gap-1">
                <span className="size-1.5 rounded-full bg-muted" />
                <span className="size-1.5 rounded-full bg-muted" />
                <span className="size-1.5 rounded-full bg-primary/70 animate-pulse" />
              </div>
            </div>
            <div className="flex-1 p-4 font-mono text-[10px] leading-relaxed text-muted-foreground overflow-y-auto space-y-1">
              <AnimatePresence initial={false}>
                {logs.map((log, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -5 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3 }}
                    className={cn(
                      'whitespace-pre-wrap',
                      log.includes('Alert:') || log.includes('error') ? 'text-primary' : '',
                      log.includes('checked') || log.includes('OK') ? 'text-success' : ''
                    )}
                  >
                    <span className="text-primary/70 select-none mr-1.5">{'>'}</span>
                    {log}
                  </motion.div>
                ))}
              </AnimatePresence>
              <div ref={terminalEndRef} />
            </div>
          </div>

          {/* Simulated Grid Stats */}
          <div className="grid grid-cols-2 gap-4">
            <div className="border border-border/30 bg-card/30 p-4 flex flex-col gap-1">
              <div className="flex items-center gap-2 font-mono text-[9px] tracking-widest text-muted-foreground uppercase">
                <Cpu className="size-3 text-primary" /> Integrity Watchdog
              </div>
              <p className="font-display text-xl uppercase mt-1">ACTIVE</p>
              <p className="font-mono text-[9px] text-success">Server-side RLS rules armed</p>
            </div>
            <div className="border border-border/30 bg-card/30 p-4 flex flex-col gap-1">
              <div className="flex items-center gap-2 font-mono text-[9px] tracking-widest text-muted-foreground uppercase">
                <Activity className="size-3 text-primary" /> Uptime Nominal
              </div>
              <p className="font-display text-xl uppercase mt-1">99.98%</p>
              <p className="font-mono text-[9px] text-muted-foreground/60">Simulated 7d metric</p>
            </div>
          </div>
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-border/20 py-6 px-6 text-center md:px-12 md:flex md:justify-between md:items-center">
        <p className="font-mono text-[9px] tracking-widest text-muted-foreground/45 uppercase">
          V1.0 / PUBLIC ACCESS CONSOLE · ALL RIGHTS RESERVED
        </p>
        <p className="mt-2 md:mt-0 font-mono text-[9px] tracking-widest text-muted-foreground/40 uppercase">
          SECURED BY SUPABASE ROW-LEVEL SECURITY
        </p>
      </footer>
    </div>
  )
}
