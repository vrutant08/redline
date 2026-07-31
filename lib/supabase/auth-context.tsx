'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Profile, RoleType } from '@/lib/types'

interface AuthContextValue {
  profile: Profile | null
  role: RoleType
  setRole: (r: RoleType) => void
  roleLabel: string
  loading: boolean
  error: string | null
  token: string | null
  clearError: () => void
  login: (email: string, pass: string) => Promise<void>
  signUp: (email: string, pass: string, name: string, userRole?: RoleType) => Promise<void>
  register: (name: string, email: string, role: string, pass: string) => Promise<void>
  signOut: () => Promise<void>
  logout: () => Promise<void>
}

const ROLE_LABELS: Record<RoleType, string> = {
  fleet_manager: 'Fleet Manager',
  driver: 'Driver',
  safety_officer: 'Safety Officer',
  financial_analyst: 'Financial Analyst',
}

const AuthContext = createContext<AuthContextValue>({
  profile: null,
  role: 'fleet_manager',
  setRole: () => {},
  roleLabel: 'Fleet Manager',
  loading: false,
  error: null,
  token: 'demo-token',
  clearError: () => {},
  login: async () => {},
  signUp: async () => {},
  register: async () => {},
  signOut: async () => {},
  logout: async () => {},
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [selectedRole, setSelectedRole] = useState<RoleType>('fleet_manager')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [token, setToken] = useState<string | null>('demo-token')
  const supabase = createClient()

  useEffect(() => {
    async function loadProfile() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          setToken('authenticated-token')
          const { data: profileData } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .maybeSingle()

          if (profileData) {
            setProfile(profileData as Profile)
            setSelectedRole(profileData.role as RoleType)
          }
        }
      } catch (err) {
        console.warn('Supabase auth not available, running demo mode:', err)
      }
    }

    loadProfile()
  }, [supabase])

  const login = async (email: string, pass: string) => {
    setError(null)
    setLoading(true)
    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password: pass,
      })
      if (signInError) throw signInError
      if (data.user) {
        setToken('authenticated-token')
        const { data: profileData } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', data.user.id)
          .maybeSingle()
        if (profileData) {
          setProfile(profileData as Profile)
          setSelectedRole(profileData.role as RoleType)
        }
      }
    } catch (err: any) {
      setError(err.message || 'Login failed')
      throw err
    } finally {
      setLoading(false)
    }
  }

  const signUp = async (email: string, pass: string, name: string, userRole: RoleType = 'fleet_manager') => {
    setError(null)
    setLoading(true)
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password: pass,
        options: {
          data: { name, role: userRole },
        },
      })
      if (signUpError) throw signUpError
      if (data.user) {
        setToken('authenticated-token')
        const { data: profileData } = await supabase
          .from('profiles')
          .insert({
            id: data.user.id,
            name,
            email,
            role: userRole,
            status: 'Active',
          })
          .select()
          .maybeSingle()
        if (profileData) {
          setProfile(profileData as Profile)
          setSelectedRole(profileData.role as RoleType)
        }
      }
    } catch (err: any) {
      setError(err.message || 'Registration failed')
      throw err
    } finally {
      setLoading(false)
    }
  }

  const register = async (name: string, email: string, role: string, pass: string) => {
    const validRole = (role === 'dispatcher' ? 'driver' : role) as RoleType
    await signUp(email, pass, name, validRole)
  }

  const signOut = async () => {
    try {
      await supabase.auth.signOut()
    } catch (err) {
      console.warn('Signout error:', err)
    }
    setProfile(null)
    setToken(null)
  }

  const currentRole = profile?.role || selectedRole

  return (
    <AuthContext.Provider
      value={{
        profile,
        role: currentRole,
        setRole: setSelectedRole,
        roleLabel: ROLE_LABELS[currentRole] || 'Fleet Manager',
        loading,
        error,
        token,
        clearError: () => setError(null),
        login,
        signUp,
        register,
        signOut,
        logout: signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return ctx
}
