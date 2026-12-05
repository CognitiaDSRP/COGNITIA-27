import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { accountService } from '../services/account'
import { setUnauthorizedHandler, type CUser } from '../services/catalyst'

interface AuthState {
  user: CUser | null
  loading: boolean
  signInWithGoogle: (idToken: string) => Promise<CUser>
  signOut: () => void
  setUser: (u: CUser) => void
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CUser | null>(null)
  const [loading, setLoading] = useState(true)
  const qc = useQueryClient()

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null)
      qc.removeQueries({ queryKey: ['mine'] })
    })
    accountService
      .me()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [qc])

  const signInWithGoogle = useCallback(async (idToken: string) => {
    const u = await accountService.signInWithGoogle(idToken)
    setUser(u)
    return u
  }, [])

  const signOut = useCallback(() => {
    accountService.signOut()
    setUser(null)
    qc.removeQueries({ queryKey: ['mine'] })
  }, [qc])

  const value = useMemo(() => ({ user, loading, signInWithGoogle, signOut, setUser }), [user, loading, signInWithGoogle, signOut])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
