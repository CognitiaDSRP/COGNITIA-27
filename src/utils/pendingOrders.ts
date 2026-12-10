/**
 * Orders that were opened (checkout) but not paid for yet. They are kept in this browser's
 * localStorage, so someone who leaves before paying (closed tab, went to their UPI app, came back
 * the next day) still sees them on their profile and can finish. The backend has no list of
 * unpaid orders, so this is the only record of them.
 *
 * Keys: `cognitia.pending-order.<userId>.<eventId>` for one event (RegisterPanel), and
 * `cognitia.cart-order.<userId>` for a cart order (CartPage). Older copies in sessionStorage are
 * read too, so an order opened before this change isn't lost.
 */
import type { CCheckout } from '../services/catalyst'

export const singleKey = (userId: string | undefined, eventId: number) => `cognitia.pending-order.${userId ?? ''}.${eventId}`
export const cartKey = (userId: string) => `cognitia.cart-order.${userId}`

export function readPending<T extends { order?: CCheckout }>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key) ?? sessionStorage.getItem(key)
    const p = JSON.parse(raw ?? 'null') as T | null
    return p?.order?.order_id ? p : null
  } catch {
    return null
  }
}
export function savePendingOrder(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage full or blocked: the order still works for this visit */
  }
}
export function clearPendingOrder(key: string) {
  localStorage.removeItem(key)
  sessionStorage.removeItem(key)
}

export type UnpaidOrder = { key: string; order: CCheckout; eventIds: number[]; fromCart: boolean }

/** Every unpaid order this browser holds for the user. */
export function unpaidOrders(userId: string | undefined): UnpaidOrder[] {
  if (!userId) return []
  const out: UnpaidOrder[] = []
  const keys = new Set<string>()
  for (const store of [localStorage, sessionStorage])
    for (let i = 0; i < store.length; i++) {
      const k = store.key(i)
      if (k && (k === cartKey(userId) || k.startsWith(`cognitia.pending-order.${userId}.`))) keys.add(k)
    }
  for (const key of keys) {
    const p = readPending<{ order: CCheckout }>(key)
    if (!p) continue
    out.push({ key, order: p.order, eventIds: p.order.events.map((e) => e.event_id), fromCart: key === cartKey(userId) })
  }
  return out
}
