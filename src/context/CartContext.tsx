import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

/**
 * The cart: events picked on the Events page, registered and paid for together on /cart.
 * Kept in this browser (localStorage), so it survives reloads and signing in. For a team event the
 * item also holds the team choice (create one, optionally named, or join with a code).
 */
export type CartTeam = { mode: 'create' | 'join'; name: string; code: string }
export type CartItem = { eventId: number; team: CartTeam }

/** The backend takes up to 20 events in one order. */
// eslint-disable-next-line react-refresh/only-export-components
export const CART_MAX = 20
const KEY = 'cognitia.cart'
const blankTeam = (): CartTeam => ({ mode: 'create', name: '', code: '' })

function load(): CartItem[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]') as CartItem[]
    return Array.isArray(raw) ? raw.filter((x) => Number.isInteger(x?.eventId)).map((x) => ({ eventId: x.eventId, team: { ...blankTeam(), ...x.team } })) : []
  } catch {
    return []
  }
}

interface Cart {
  items: CartItem[]
  count: number
  has: (eventId: number) => boolean
  add: (eventId: number) => boolean
  remove: (eventId: number) => void
  toggle: (eventId: number) => void
  setTeam: (eventId: number, team: Partial<CartTeam>) => void
  removeMany: (eventIds: number[]) => void
  /** the cart drawer */
  open: boolean
  setOpen: (o: boolean) => void
}

const Ctx = createContext<Cart | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(load)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(items))
  }, [items])
  // another tab changed the cart
  useEffect(() => {
    const on = (e: StorageEvent) => e.key === KEY && setItems(load())
    window.addEventListener('storage', on)
    return () => window.removeEventListener('storage', on)
  }, [])

  const has = useCallback((id: number) => items.some((x) => x.eventId === id), [items])
  const add = useCallback(
    (id: number) => {
      if (items.some((x) => x.eventId === id)) return true
      if (items.length >= CART_MAX) return false
      setItems((xs) => [...xs, { eventId: id, team: blankTeam() }])
      return true
    },
    [items],
  )
  const remove = useCallback((id: number) => setItems((xs) => xs.filter((x) => x.eventId !== id)), [])
  const removeMany = useCallback((ids: number[]) => setItems((xs) => xs.filter((x) => !ids.includes(x.eventId))), [])
  const toggle = useCallback((id: number) => (items.some((x) => x.eventId === id) ? remove(id) : void add(id)), [items, add, remove])
  const setTeam = useCallback((id: number, team: Partial<CartTeam>) => setItems((xs) => xs.map((x) => (x.eventId === id ? { ...x, team: { ...x.team, ...team } } : x))), [])

  const value = useMemo(() => ({ items, count: items.length, has, add, remove, toggle, setTeam, removeMany, open, setOpen }), [items, has, add, remove, toggle, setTeam, removeMany, open])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useCart must be used inside CartProvider')
  return c
}
