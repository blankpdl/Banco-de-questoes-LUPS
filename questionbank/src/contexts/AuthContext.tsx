import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from '@/database/client'
import { fetchIsAdmin, signInWithPassword, signOut as doSignOut } from '@/services/auth'

interface AuthState {
  user: User | null
  isAdmin: boolean
  /** Verdadeiro enquanto a sessão e o papel de administrador são verificados. */
  loading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [sessionReady, setSessionReady] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [roleReady, setRoleReady] = useState(false)

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null)
      setSessionReady(true)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = user?.id ?? null
  useEffect(() => {
    if (!sessionReady) return
    if (!userId) {
      setIsAdmin(false)
      setRoleReady(true)
      return
    }
    let cancelled = false
    setRoleReady(false)
    fetchIsAdmin(userId)
      .then((v) => !cancelled && setIsAdmin(v))
      .catch(() => !cancelled && setIsAdmin(false))
      .finally(() => !cancelled && setRoleReady(true))
    return () => {
      cancelled = true
    }
  }, [userId, sessionReady])

  const signIn = useCallback((email: string, password: string) => signInWithPassword(email, password), [])
  const signOut = useCallback(() => doSignOut(), [])

  const value = useMemo<AuthState>(
    () => ({ user, isAdmin, loading: !sessionReady || !roleReady, signIn, signOut }),
    [user, isAdmin, sessionReady, roleReady, signIn, signOut],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth fora do AuthProvider')
  return ctx
}
