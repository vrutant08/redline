'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Profile, RoleType } from '@/lib/types'

interface AuthContextValue {
  profile: Profile | null
  role: RoleType
  roleLabel: string
  loading: boolean
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue>({
  profile: null,
  role: 'driver',
  roleLabel: 'Driver',
  loading: true,
  signOut: async () => {},
})

const ROLE_LABELS: Record<RoleType, string> = {
  fleet_manager: 'Fleet Manager',
  driver: 'Driver',
  safety_officer: 'Safety Officer',
  financial_analyst: 'Financial Analyst',
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    async function loadProfile() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
          setLoading(false)
          return
        }

        const { data: profileData } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle()

        if (profileData) {
          setProfile(profileData as Profile)
        } else {
          // Fallback: If user has no profile in the table, create one using auth metadata
          const { data: newProfile } = await supabase
            .from('profiles')
            .insert({
              id: user.id,
              name: user.user_metadata?.name || 'User',
              email: user.email || '',
              role: (user.user_metadata?.role || 'fleet_manager') as RoleType,
              status: 'active',
            })
            .select()
            .maybeSingle()
          
          if (newProfile) setProfile(newProfile as Profile)
        }
      } catch (err) {
        console.error('Failed to load profile:', err)
      } finally {
        setLoading(false)
      }
    }

    loadProfile()

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_IN' && session?.user) {
          const { data: profileData } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .maybeSingle()
          
          if (profileData) {
            setProfile(profileData as Profile)
          } else {
            const { data: newProfile } = await supabase
              .from('profiles')
              .insert({
                id: session.user.id,
                name: session.user.user_metadata?.name || 'User',
                email: session.user.email || '',
                role: (session.user.user_metadata?.role || 'fleet_manager') as RoleType,
                status: 'active',
              })
              .select()
              .maybeSingle()
            if (newProfile) setProfile(newProfile as Profile)
          }
        } else if (event === 'SIGNED_OUT') {
          setProfile(null)
        }
      },
    )

    return () => subscription.unsubscribe()
  }, [supabase])

  const signOut = async () => {
    await supabase.auth.signOut()
    setProfile(null)
    window.location.href = '/login'
  }

  const role = profile?.role ?? 'driver'

  return (
    <AuthContext.Provider
      value={{
        profile,
        role,
        roleLabel: ROLE_LABELS[role],
        loading,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
