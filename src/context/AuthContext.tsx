import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { accountService } from '../services/account'
import { setUnauthorizedHandler, token, type CUser } from '../services/catalyst'

interface AuthState {
  user: CUser | null
  loading: boolean
  signInWithGoogle: (idToken: string) => Promise<CUser>
  signOut: () => void
  setUser: (u: CUser) => void
}

const AuthContext = createContext<AuthState | null>(null)

/*
 * The signed-in user is remembered next to the session token, so opening the site doesn't call
 * the backend just to ask who is signed in. While the token hasn't expired the remembered user is
 * used as is; it is refreshed whenever the dashboard data loads (GET /me/overview), and a token
 * the backend rejects signs the person out.
 */
const USER_KEY = 'cognitia.user'
const tokenExpired = (t: string) => {
  try {
    const { exp } = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: number }
    return !!exp && exp * 1000 < Date.now() + 60_000
  } catch {
    return true
  }
}
function rememberedUser(): CUser | null {
  const t = token.get()
  if (!t || tokenExpired(t)) return null
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) ?? 'null') as CUser | null
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [remembered] = useState(rememberedUser)
  const [user, setUser] = useState<CUser | null>(remembered)
  const [loading, setLoading] = useState(!remembered)
  const qc = useQueryClient()

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null)
      qc.removeQueries({ queryKey: ['mine'] })
    })
    if (remembered) return
    accountService
      .me()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [qc, remembered])

  useEffect(() => {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user))
    else localStorage.removeItem(USER_KEY)
  }, [user])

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
