import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Check, ShoppingBag, Trash2, Users, X } from 'lucide-react'
import { CART_MAX, useCart } from '../../context/CartContext'
import { useToast } from '../../context/ToastContext'
import { useAuth } from '../../context/AuthContext'
import { loginFor } from '../../utils/login'
import { useEvents, useMyEntries } from '../../hooks/queries'
import { fee, isTeamEvent, registrationWindow, teamRange, WINDOW_META } from '../../services/account'
import type { CEvent } from '../../services/catalyst'
import { cn, fmtDateTime, rupees } from '../../utils/format'
import { lockPageScroll } from '../../utils/scrollLock'
import { eventImage } from '../events/EventCard'

/** Why an event in the cart can't be checked out right now (or null when it can). */
// eslint-disable-next-line react-refresh/only-export-components
export function cartBlock(e: CEvent, registered: boolean): string | null {
  if (registered) return "You're already registered"
  const w = registrationWindow(e)
  return WINDOW_META[w].canRegister ? null : WINDOW_META[w].label
}

/** Add an event to the cart, or show that it is in it. `compact` is the round icon version for cards. */
export function AddToCart({ event, compact, className }: { event: CEvent; compact?: boolean; className?: string }) {
  const cart = useCart()
  const toast = useToast()
  const { user, loading } = useAuth()
  const nav = useNavigate()
  const inCart = cart.has(event.event_id)
  const onClick = (ev: React.MouseEvent) => {
    ev.stopPropagation()
    if (loading) return
    // the cart is only for signed-in participants: send everyone else to sign in, then back to this event
    if (!user && !inCart) {
      toast({ kind: 'info', title: 'Sign in to add events to your cart.' })
      nav(loginFor(event.event_id))
      return
    }
    if (inCart) {
      cart.remove(event.event_id)
      return
    }
    if (!cart.add(event.event_id)) return toast({ kind: 'info', title: `The cart holds up to ${CART_MAX} events.` })
    cart.setOpen(true)
  }
  if (compact)
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={inCart}
        aria-label={inCart ? `Remove ${event.name} from the cart` : `Add ${event.name} to the cart`}
        title={inCart ? 'In your cart' : 'Add to cart'}
        className={cn(
          'relative z-10 grid size-11 shrink-0 place-items-center rounded-full border transition md:size-9',
          inCart ? 'border-emerald-400/60 bg-emerald-400/15 text-emerald-200' : 'border-blood-500/45 text-gold-200 hover:border-blood-500/70 hover:bg-blood-900/50',
          className,
        )}
      >
        {inCart ? <Check className="size-4" aria-hidden /> : <ShoppingBag className="size-4" aria-hidden />}
      </button>
    )
  return (
    <button type="button" onClick={onClick} aria-pressed={inCart} className={cn('btn btn-ghost w-full', inCart && 'border-emerald-400/50 text-emerald-200', className)}>
      {inCart ? <Check className="size-4" aria-hidden /> : <ShoppingBag className="size-4" aria-hidden />}
      {inCart ? 'In your cart · remove' : 'Add to cart'}
    </button>
  )
}

/** The bag in the top bar, with how many events are in it. */
export function CartButton({ className }: { className?: string }) {
  const { count, setOpen } = useCart()
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-label={count ? `Your cart: ${count} event${count === 1 ? '' : 's'}` : 'Your cart is empty'}
      className={cn('relative grid size-11 place-items-center rounded-full border border-blood-700/50 text-gold-200 transition hover:border-blood-500/70 hover:bg-blood-900/50 md:size-10', className)}
    >
      <ShoppingBag className="size-[18px]" aria-hidden />
      <AnimatePresence>
        {count > 0 && (
          <motion.span
            key={count}
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.4, opacity: 0 }}
            className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-gradient-to-br from-blood-400 to-blood-600 px-1 text-[0.65rem] font-bold text-parchment-50 shadow-[0_0_12px_rgb(255_43_59/.6)]"
          >
            {count}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  )
}

/** The cart, sliding in from the right: what's in it, the total, and the way to checkout. */
export function CartDrawer() {
  const cart = useCart()
  const nav = useNavigate()
  const { data: events } = useEvents()
  const { data: entries } = useMyEntries({ passive: true })
  const { open, setOpen } = cart

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    const unlock = lockPageScroll()
    return () => {
      document.removeEventListener('keydown', onKey)
      unlock()
    }
  }, [open, setOpen])

  const byId = new Map((events ?? []).map((e) => [e.event_id, e]))
  const lines = cart.items.map((i) => byId.get(i.eventId)).filter((e): e is NonNullable<typeof e> => !!e)
  const registered = new Set((entries ?? []).map((x) => x.event.event_id))
  const ready = lines.filter((e) => !cartBlock(e, registered.has(e.event_id)))
  const total = ready.reduce((t, e) => t + fee(e), 0)

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[85]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/70 backdrop-blur-[2px]" onClick={() => setOpen(false)} aria-hidden />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Your cart"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-y-0 right-0 flex w-full max-w-[420px] flex-col border-l border-blood-700/45 bg-[linear-gradient(180deg,#1a0b0c,#0d0707)] shadow-[-30px_0_80px_-20px_rgba(0,0,0,.9)]"
          >
            <div className="h-px bg-gradient-to-r from-transparent via-gold-300/70 to-transparent" aria-hidden />
            <header className="flex shrink-0 items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-3 sm:px-6 sm:pt-6 sm:pb-4">
              <div>
                <p className="font-display text-[0.62rem] tracking-[0.3em] text-gold-400 uppercase">Your cart</p>
                <h2 className="font-display text-2xl tracking-[0.04em] text-parchment-50 uppercase">
                  {lines.length} event{lines.length === 1 ? '' : 's'}
                </h2>
              </div>
              <button onClick={() => setOpen(false)} className="grid size-11 place-items-center rounded-full border border-white/10 text-parchment-200 hover:text-parchment-50" aria-label="Close the cart">
                <X className="size-4" />
              </button>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6">
              {lines.length === 0 ? (
                <div className="grid h-full place-items-center pb-16 text-center">
                  <div>
                    <ShoppingBag className="mx-auto size-10 text-gold-400/60" aria-hidden />
                    <p className="mt-4 font-display text-lg text-parchment-100">Your cart is empty</p>
                    <p className="mt-1 text-sm text-parchment-400">Add events from the Events page and register for all of them in one go, with one payment.</p>
                    <Link to="/events" onClick={() => setOpen(false)} className="btn-ornate is-solid mt-6 !px-5 !py-2.5 text-[0.7rem]">
                      Browse events <ArrowRight className="size-3.5" aria-hidden />
                    </Link>
                  </div>
                </div>
              ) : (
                <ul className="space-y-3 pb-4">
                  <AnimatePresence initial={false}>
                    {lines.map((e) => {
                      const block = cartBlock(e, registered.has(e.event_id))
                      return (
                        <motion.li key={e.event_id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 40 }} className={cn('flex gap-3 rounded-xl border bg-ink-950/60 p-3', block ? 'border-white/10 opacity-70' : 'border-blood-700/40')}>
                          <img src={eventImage(e)} alt="" className="size-16 shrink-0 rounded-lg object-cover" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-display text-[0.95rem] tracking-[0.03em] text-parchment-50 uppercase">{e.name}</p>
                            <p className="truncate text-xs text-parchment-400">{e.start_time ? fmtDateTime(e.start_time) : 'Date to be announced'}</p>
                            <p className="mt-1 flex items-center gap-2 text-xs text-parchment-300">
                              {isTeamEvent(e) && (
                                <span className="inline-flex items-center gap-1">
                                  <Users className="size-3" aria-hidden /> {teamRange(e)}
                                </span>
                              )}
                              {block && <span className="text-amber-300">{block}</span>}
                            </p>
                          </div>
                          <div className="flex flex-col items-end justify-between">
                            <span className={cn('font-display', fee(e) ? 'text-gold-100' : 'text-emerald-300')}>{rupees(fee(e))}</span>
                            <button onClick={() => cart.remove(e.event_id)} className="grid size-11 place-items-center text-parchment-400 hover:text-blood-300" aria-label={`Remove ${e.name}`}>
                              <Trash2 className="size-4" />
                            </button>
                          </div>
                        </motion.li>
                      )
                    })}
                  </AnimatePresence>
                </ul>
              )}
            </div>

            {lines.length > 0 && (
              <footer className="shrink-0 border-t border-blood-700/40 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6 sm:pt-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm text-parchment-300">
                    Total · {ready.length} event{ready.length === 1 ? '' : 's'}
                  </span>
                  <span className="font-display text-3xl text-parchment-50">{rupees(total)}</span>
                </div>
                <p className="mt-1 text-xs text-parchment-400">One UPI payment covers every paid event. Free events are registered straight away.</p>
                <button
                  disabled={!ready.length}
                  onClick={() => {
                    setOpen(false)
                    nav('/cart')
                  }}
                  className="btn-ornate is-solid mt-4 w-full"
                >
                  Checkout <ArrowRight className="size-4" aria-hidden />
                </button>
                <Link to="/events" onClick={() => setOpen(false)} className="mt-3 block text-center text-sm text-parchment-400 underline-offset-4 hover:text-parchment-100 hover:underline">
                  Add more events
                </Link>
              </footer>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
