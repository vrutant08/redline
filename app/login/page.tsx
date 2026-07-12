'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { createClient } from '@/lib/supabase/client'
import { ALL_ROLES, ROLE_LABELS, type RoleType } from '@/lib/types'
import { User, Mail, Key } from 'lucide-react'

export default function LoginPage() {
  const [isSignUp, setIsSignUp] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [role, setRole] = useState<RoleType>('fleet_manager')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      if (isSignUp) {
        // Sign up
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              name,
              role,
            },
          },
        })

        if (authError) throw authError
        if (!authData.user) throw new Error('Signup failed — no user returned')

        // Profile insertion is now handled automatically by the DB trigger!
        // No manual client-side insert into 'profiles' is needed.

        // Force sign out immediately to prevent auto-login
        await supabase.auth.signOut()

        setSuccess('ACCOUNT CREATED SUCCESSFULLY! PLEASE SIGN IN.')
        setIsSignUp(false)
      } else {
        // Sign in
        const { error: authError } = await supabase.auth.signInWithPassword({
          email,
          password,
        })

        if (authError) throw authError

        router.push('/console')
        router.refresh()
      }
    } catch (err: any) {
      setError(err.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-svh items-center justify-center bg-background p-4">
      {/* Background glow */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 60% 40% at 50% 100%, oklch(0.35 0.16 27 / 40%), transparent 70%)',
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 w-full max-w-md"
      >
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="font-display text-4xl tracking-tight">
            REDLINE<span className="text-primary">.</span>
          </h1>
          <p className="mt-2 font-mono text-[10px] tracking-[0.4em] text-muted-foreground uppercase">
            {isSignUp ? 'OPERATOR REGISTRATION' : 'OPERATOR AUTHENTICATION'}
          </p>
        </div>

        {/* Form card */}
        <div className="border border-border bg-card p-6">
          <div className="mb-6">
            <p className="font-mono text-[10px] tracking-[0.3em] text-muted-foreground uppercase">
              <span className="text-primary">{'>'}</span> {isSignUp ? 'INITIALIZE OPERATOR NODE' : 'SECURE CONSOLE ACCESS'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {isSignUp && (
              <div>
                <label
                  htmlFor="name"
                  className="mb-1.5 block font-mono text-[9px] tracking-[0.3em] text-muted-foreground uppercase"
                >
                  Full Name
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-muted-foreground/50">
                    <User className="size-4" />
                  </span>
                  <input
                    id="name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full border border-input bg-secondary pl-10 pr-3 py-2.5 font-mono text-sm tracking-wider text-foreground placeholder:text-muted-foreground/30 focus:outline-2 focus:outline-ring"
                    placeholder="John Doe"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block font-mono text-[9px] tracking-[0.3em] text-muted-foreground uppercase"
              >
                Email Address
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-muted-foreground/50">
                  <Mail className="size-4" />
                </span>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full border border-input bg-secondary pl-10 pr-3 py-2.5 font-mono text-sm tracking-wider text-foreground placeholder:text-muted-foreground/30 focus:outline-2 focus:outline-ring"
                  placeholder="name@company.com"
                />
              </div>
            </div>

            {isSignUp && (
              <div>
                <label
                  htmlFor="role"
                  className="mb-1.5 block font-mono text-[9px] tracking-[0.3em] text-muted-foreground uppercase"
                >
                  Assigned Console Role
                </label>
                <select
                  id="role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as RoleType)}
                  className="w-full border border-input bg-secondary px-3 py-2.5 font-mono text-sm tracking-wider text-foreground uppercase focus:outline-2 focus:outline-ring cursor-pointer"
                >
                  {ALL_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r].toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block font-mono text-[9px] tracking-[0.3em] text-muted-foreground uppercase"
              >
                Console Passphrase
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-muted-foreground/50">
                  <Key className="size-4" />
                </span>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  className="w-full border border-input bg-secondary pl-10 pr-3 py-2.5 font-mono text-sm tracking-wider text-foreground placeholder:text-muted-foreground/30 focus:outline-2 focus:outline-ring"
                  placeholder="•••••••• (Min 8 chars)"
                />
              </div>
            </div>

            {success && (
              <div className="border border-success/40 bg-success/10 px-3 py-2 font-mono text-xs text-success text-center uppercase">
                {success}
              </div>
            )}

            {error && (
              <div className="border border-primary/40 bg-primary/10 px-3 py-2 font-mono text-xs text-primary uppercase">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full border border-primary bg-background/50 px-4 py-3 font-mono text-xs tracking-widest text-primary uppercase transition-colors hover:bg-primary hover:text-primary-foreground disabled:opacity-50"
            >
              {loading ? 'PROCESSING...' : isSignUp ? 'INITIALIZE ACCOUNT' : 'SIGN IN'}
            </button>
          </form>

          <div className="mt-6 border-t border-border pt-4 text-center">
            <button
              onClick={() => {
                setIsSignUp(!isSignUp)
                setError('')
                setSuccess('')
              }}
              className="font-mono text-[10px] tracking-[0.25em] text-muted-foreground transition-colors hover:text-foreground uppercase"
            >
              {isSignUp ? (
                <>ALREADY REGISTERED? <span className="text-primary hover:underline">LOGIN HERE</span></>
              ) : (
                <>NEW OPERATOR? <span className="text-primary hover:underline">REGISTER HERE</span></>
              )}
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-4 text-center">
          <p className="font-mono text-[9px] tracking-[0.3em] text-muted-foreground/50">
            V1.0 / HACKATHON BUILD
          </p>
        </div>
      </motion.div>
    </div>
  )
}
