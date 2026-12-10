import { useMemo, useState } from 'react'
import { PhoneHero } from '../../components/common/Phone'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Crown, Hourglass, Lock, ShoppingBag, Trash2, UserPlus, Users, XCircle } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useCart, type CartTeam } from '../../context/CartContext'
import { useDocumentMeta } from '../../hooks/useDocumentMeta'
import { useEvents, useMyEntries } from '../../hooks/queries'
import {
  displayName,
  fee,
  isDefaultTeamName,
  isProfileComplete,
  isTeamEvent,
  registerFreeLines,
  schoolShort,
  startCartCheckout,
  submitCartPayment,
  teamRange,
  yearLabel,
  type CartLine,
  type LineResult,
  type TeamChoice,
} from '../../services/account'
import { ApiError, type CCheckout, type CEvent } from '../../services/catalyst'
import { cn, fmtDateTime, rupees } from '../../utils/format'
import { cartBlock } from '../../components/cart/Cart'
import { CompleteProfile } from '../../components/common/CompleteProfile'
import { PayStep } from '../../components/common/PayStep'
import { Spinner } from '../../components/common/UI'
import { eventImage } from '../../components/events/EventCard'
import { JoinCode } from '../../components/events/RegisterPanel'

const CODE = /^[A-HJ-NP-Z2-9]{7}$/
const choiceOf = (e: CEvent, t: CartTeam): TeamChoice => (!isTeamEvent(e) ? { kind: 'solo' } : t.mode === 'join' ? { kind: 'join', code: t.code } : { kind: 'create', name: t.name })

/** an order opened from the cart but not paid yet, kept for this browser tab */
type Pending = { order: CCheckout; lines: { eventId: number; choice: TeamChoice }[] }
const pendingKey = (uid: string) => `cognitia.cart-order.${uid}`
function loadPending(uid: string | undefined): Pending | null {
  if (!uid) return null
  try {
    const p = JSON.parse(sessionStorage.getItem(pendingKey(uid)) ?? 'null') as Pending | null
    return p?.order?.order_id ? p : null
  } catch {
    return null
  }
}

type Step = 'review' | 'pay' | 'done'

/** Panel in the site's carved style: wine-dark, gold hairline on top, gold corners. */
function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('relative overflow-hidden rounded-2xl border border-blood-700/40 bg-[linear-gradient(160deg,rgba(60,14,18,.55),rgba(14,8,8,.92)_55%)] p-5 shadow-[0_30px_60px_-40px_rgba(0,0,0,.9)] sm:p-6', className)}>
      <span className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-gold-300/60 to-transparent" aria-hidden />
      {children}
    </section>
  )
}

/**
 * Checkout for the cart. Paid events go into one order (POST /transactions/checkout with all their
 * ids and team names) paid with one UPI payment; free events are registered directly. Joining a
 * friend's team happens right after registering, as for a single event.
 */
export default function CartPage() {
  useDocumentMeta('Your cart')
  const { user } = useAuth()
  const cart = useCart()
  const nav = useNavigate()
  const qc = useQueryClient()
  const { data: events, isLoading } = useEvents()
  const { data: entries } = useMyEntries()
  const [pending, setPending] = useState<Pending | null>(() => loadPending(user?.id))
  const [step, setStep] = useState<Step>(pending ? 'pay' : 'review')
  const [order, setOrder] = useState<CCheckout | null>(pending?.order ?? null)
  const [results, setResults] = useState<LineResult[]>([])
  const [agreed, setAgreed] = useState(false)
  const [agreeErr, setAgreeErr] = useState(false)
  const [codeErrs, setCodeErrs] = useState<Record<number, string>>({})

  const byId = useMemo(() => new Map((events ?? []).map((e) => [e.event_id, e])), [events])
  const registered = new Set((entries ?? []).map((x) => x.event.event_id))
  const all = cart.items.map((i) => ({ item: i, event: byId.get(i.eventId) })).filter((x): x is { item: (typeof cart.items)[number]; event: NonNullable<typeof x.event> } => !!x.event)
  const ready = all.filter((x) => !cartBlock(x.event, registered.has(x.event.event_id)))
  const blocked = all.filter((x) => cartBlock(x.event, registered.has(x.event.event_id)))
  const lines: CartLine[] = ready.map((x) => ({ event: x.event, choice: choiceOf(x.event, x.item.team) }))
  // the entry fee is paid once per team, by its leader: joining a team with a code is never charged
  const charged = (l: CartLine) => fee(l.event) > 0 && l.choice.kind !== 'join'
  const paid = lines.filter(charged)
  const free = lines.filter((l) => !charged(l))
  const total = paid.reduce((t, l) => t + fee(l.event), 0)
  // the lines of an order already opened (they may have left the cart meanwhile)
  const pendingLines: CartLine[] = (pending?.lines ?? []).map((l) => ({ event: byId.get(l.eventId)!, choice: l.choice })).filter((l) => !!l.event)

  const go = useMutation({
    mutationFn: async () => {
      const freeResults = free.length ? await registerFreeLines(free, user!) : []
      const o = paid.length ? await startCartCheckout(paid) : null
      return { freeResults, order: o }
    },
    onSuccess: ({ freeResults, order: o }) => {
      cart.removeMany(freeResults.filter((r) => r.ok).map((r) => r.event.event_id))
      setResults(freeResults)
      qc.invalidateQueries({ queryKey: ['mine'] })
      if (o) {
        const p: Pending = { order: o, lines: paid.map((l) => ({ eventId: l.event.event_id, choice: l.choice })) }
        sessionStorage.setItem(pendingKey(user!.id), JSON.stringify(p))
        setPending(p)
        setOrder(o)
        setStep('pay')
      } else setStep('done')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    },
    onError: () => qc.invalidateQueries({ queryKey: ['mine'] }),
  })

  const err = go.error instanceof ApiError ? go.error.message : go.error ? 'Something went wrong. Please try again.' : null

  const confirm = (e: React.FormEvent) => {
    e.preventDefault()
    const bad: Record<number, string> = {}
    for (const x of ready) if (isTeamEvent(x.event) && x.item.team.mode === 'join' && !CODE.test(x.item.team.code.trim().toUpperCase())) bad[x.event.event_id] = 'Join codes are 7 letters and digits, like A7K9M2P.'
    setCodeErrs(bad)
    if (Object.keys(bad).length) return
    if (!agreed) return setAgreeErr(true)
    go.mutate()
  }

  const header = (
    <header className="mb-8">
      <p className="font-display text-[0.7rem] tracking-[0.35em] text-gold-400 uppercase max-md:hidden">Registration</p>
      <h1 className="mt-2 max-md:hidden page-title">
        {step === 'done' ? 'All set' : step === 'pay' ? 'One payment' : 'Your cart'}
      </h1>
      <ol className="mt-6 flex max-w-md max-md:mx-auto max-md:mt-0 items-center gap-2" aria-label="Checkout steps">
        {(['review', 'pay', 'done'] as const).map((s, k, arr) => {
          const i = arr.indexOf(step)
          return (
            <li key={s} className="flex flex-1 items-center gap-2" aria-current={k === i ? 'step' : undefined}>
              <span className={cn('grid size-6 shrink-0 place-items-center rounded-full border text-[0.7rem] font-semibold', k < i ? 'border-emerald-400/60 bg-emerald-400/15 text-emerald-300' : k === i ? 'border-blood-400 bg-blood-900/60 text-parchment-50' : 'border-white/15 text-parchment-400')}>
                {k < i ? <Check className="size-3" aria-hidden /> : k + 1}
              </span>
              <span className={cn('text-xs', k === i ? 'text-parchment-50' : 'text-parchment-400')}>{['Review', 'Payment', 'Done'][k]}</span>
              {k < arr.length - 1 && <span className="h-px flex-1 bg-blood-700/45" aria-hidden />}
            </li>
          )
        })}
      </ol>
    </header>
  )

  let body: React.ReactNode
  if (isLoading) {
    body = (
      <div className="grid place-items-center py-24">
        <Spinner />
      </div>
    )
  } else if (step === 'done') {
    body = <DoneView results={results} onProfile={() => nav('/profile?tab=events')} />
  } else if (step === 'pay' && order && user) {
    body = (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <Panel>
          <PayStep
            order={order}
            onSubmit={async (utr, url) => {
              const r = await submitCartPayment(order, utr, url, pendingLines, user)
              sessionStorage.removeItem(pendingKey(user.id))
              cart.removeMany(pendingLines.map((l) => l.event.event_id))
              qc.invalidateQueries({ queryKey: ['mine'] })
              setResults((prev) => [...prev, ...r.map((x) => ({ ...x, pendingPayment: true }))])
              setPending(null)
              setStep('done')
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          />
        </Panel>
        <Panel className="h-fit">
          <p className="font-display text-[0.62rem] tracking-[0.3em] text-gold-400 uppercase">This payment covers</p>
          <ul className="mt-3 divide-y divide-blood-700/30">
            {pendingLines.map((l) => (
              <li key={l.event.event_id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="min-w-0">
                  <span className="block truncate text-parchment-50">{l.event.name}</span>
                  <span className="text-xs text-parchment-400">{l.choice.kind === 'join' ? `Joining ${l.choice.code.toUpperCase()}` : l.choice.kind === 'create' ? (l.choice.name.trim() ? `Team: ${l.choice.name.trim()}` : 'New team') : 'Solo'}</span>
                </span>
                <span className="font-display text-gold-100">{rupees(fee(l.event))}</span>
              </li>
            ))}
          </ul>
          {results.length > 0 && <p className="mt-3 text-xs text-emerald-300">Free events in your cart are already registered.</p>}
          <button
            type="button"
            className="mt-5 text-xs text-parchment-400 underline underline-offset-4 hover:text-parchment-100"
            onClick={() => {
              if (!window.confirm('Cancel this order? You have not been charged by us; if you already paid, submit the proof instead.')) return
              sessionStorage.removeItem(pendingKey(user.id))
              setPending(null)
              setOrder(null)
              setStep('review')
            }}
          >
            Cancel this order and go back to the cart
          </button>
        </Panel>
      </div>
    )
  } else if (!all.length) {
    body = (
      <Panel className="py-14 text-center">
        <ShoppingBag className="mx-auto size-12 text-gold-400/60" aria-hidden />
        <p className="mt-4 font-display text-xl text-parchment-50">Your cart is empty</p>
        <p className="mx-auto mt-2 max-w-sm text-parchment-400">Pick events on the Events page with the bag button, then register for all of them here with one payment.</p>
        <Link to="/events" className="btn-ornate is-solid mt-7">
          Browse events <ArrowRight className="size-4" aria-hidden />
        </Link>
      </Panel>
    )
  } else if (!user) {
    body = (
      <Panel className="py-12 text-center">
        <Lock className="mx-auto size-10 text-gold-300" aria-hidden />
        <p className="mt-4 font-display text-xl text-parchment-50">Sign in to check out</p>
        <p className="mx-auto mt-2 max-w-sm text-parchment-400">Your cart is kept. Sign in with Google and you come straight back here.</p>
        <Link to="/login?next=%2Fcart" className="btn-ornate is-solid mt-7">
          Sign in
        </Link>
      </Panel>
    )
  } else if (!isProfileComplete(user)) {
    body = (
      <Panel>
        <p className="mb-5 text-parchment-300">Before your first registration, complete your details. The event team uses them to reach you.</p>
        <CompleteProfile submitLabel="Save and continue" />
      </Panel>
    )
  } else {
    const rows: [string, string][] = [
      ['Name', displayName(user)],
      ['Email', user.email],
      ...(user.university_id ? ([['University ID', user.university_id]] as [string, string][]) : []),
      ['School', user.school_name ? schoolShort(user.school_name) : '—'],
      ...(user.year_of_study ? ([['Year', yearLabel(user.year_of_study)]] as [string, string][]) : []),
      ['Phone', user.phone_number ?? '—'],
    ]
    body = (
      <form noValidate onSubmit={confirm} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-4">
          <AnimatePresence initial={false}>
            {ready.map(({ item, event: e }) => (
              <motion.div key={e.event_id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -30 }}>
                <Panel className="!p-4 sm:!p-5">
                  <div className="flex gap-3 sm:gap-4">
                    <img src={eventImage(e)} alt="" className="aspect-video w-16 shrink-0 self-start rounded-lg object-cover sm:size-24 sm:rounded-xl" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2 sm:flex-nowrap sm:gap-3">
                        <div className="min-w-0">
                          <p className="font-display text-[1.1rem] leading-tight tracking-[0.03em] wrap-anywhere text-parchment-50 uppercase">{e.name}</p>
                          <p className="mt-1 text-sm text-parchment-400">
                            {e.start_time ? fmtDateTime(e.start_time) : 'Date to be announced'} · {e.venue}
                          </p>
                          <p className="mt-1 text-xs text-parchment-300">{isTeamEvent(e) ? `Teams of ${teamRange(e)}` : 'Solo'}</p>
                        </div>
                        <div className="ml-auto flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
                          <span className={cn('font-display text-xl', fee(e) && !(isTeamEvent(e) && item.team.mode === 'join') ? 'text-gold-100' : 'text-emerald-300')}>{isTeamEvent(e) && item.team.mode === 'join' && fee(e) ? 'Covered' : rupees(fee(e))}</span>
                          <button type="button" onClick={() => cart.remove(e.event_id)} className="grid size-11 place-items-center text-parchment-400 hover:text-blood-300 sm:size-auto" aria-label={`Remove ${e.name} from the cart`}>
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                  {isTeamEvent(e) && <TeamPicker event={e} team={item.team} error={codeErrs[e.event_id]} onChange={(t) => {
                        cart.setTeam(e.event_id, t)
                        // the message goes as soon as the code is being fixed
                        if (codeErrs[e.event_id]) setCodeErrs((m) => Object.fromEntries(Object.entries(m).filter(([k]) => Number(k) !== e.event_id)))
                      }} />}
                </Panel>
              </motion.div>
            ))}
          </AnimatePresence>
          {blocked.length > 0 && (
            <Panel className="!p-4">
              <p className="text-sm text-amber-200">These can't be checked out and are left out:</p>
              <ul className="mt-2 space-y-1.5 text-sm">
                {blocked.map(({ event: e }) => (
                  <li key={e.event_id} className="flex items-center justify-between gap-3">
                    <span className="text-parchment-200">
                      {e.name} <span className="text-parchment-400">· {cartBlock(e, registered.has(e.event_id))}</span>
                    </span>
                    <button type="button" onClick={() => cart.remove(e.event_id)} className="text-xs text-parchment-400 underline underline-offset-4 hover:text-parchment-100">
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          <Link to="/events" className="inline-flex items-center gap-2 text-sm text-parchment-400 hover:text-parchment-100">
            <ArrowLeft className="size-4" aria-hidden /> Add more events
          </Link>
        </div>

        <div className="space-y-4 lg:sticky lg:top-24 lg:h-fit">
          <Panel>
            <div className="flex items-center justify-between">
              <p className="font-display text-[0.62rem] tracking-[0.3em] text-gold-400 uppercase">Participant</p>
              <Link to="/profile?tab=account" className="text-xs text-parchment-400 underline-offset-4 hover:text-parchment-100 hover:underline">
                Edit details
              </Link>
            </div>
            <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
              {rows.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-parchment-400">{k}</dt>
                  <dd className="truncate text-parchment-50">{v}</dd>
                </div>
              ))}
            </dl>
          </Panel>
          <Panel>
            <p className="font-display text-[0.62rem] tracking-[0.3em] text-gold-400 uppercase">Summary</p>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-parchment-300">
                  Paid events · {paid.length}
                </dt>
                <dd className="text-parchment-50">{rupees(total)}</dd>
              </div>
              {free.length > 0 && (
                <div className="flex justify-between">
                  <dt className="text-parchment-300">Free or joining a team · {free.length}</dt>
                  <dd className="text-emerald-300">No charge</dd>
                </div>
              )}
              <div className="flex items-baseline justify-between border-t border-blood-700/35 pt-3">
                <dt className="text-parchment-200">To pay</dt>
                <dd className="font-display text-3xl text-parchment-50">{rupees(total)}</dd>
              </div>
            </dl>
            {paid.length > 0 && <p className="mt-2 text-xs text-parchment-400">One UPI payment for all paid events, then one screenshot and UTR.</p>}
            <label className={cn('mt-5 flex items-start gap-3 text-sm', agreeErr && !agreed ? 'text-blood-200' : 'text-parchment-300')}>
              <input
                type="checkbox"
                className="mt-0.5 size-4 accent-[#d6121f]"
                checked={agreed}
                onChange={(ev) => {
                  setAgreed(ev.target.checked)
                  setAgreeErr(false)
                }}
              />
              <span>My details are correct and I accept the rules of every event in this cart.</span>
            </label>
            {agreeErr && !agreed && <p className="mt-1 text-sm text-blood-300">Tick the box to continue.</p>}
            {err && (
              <p role="alert" className="mt-4 rounded-lg border border-blood-500/50 bg-blood-900/40 p-3 text-sm text-blood-200">
                {err}
              </p>
            )}
            <button type="submit" disabled={go.isPending || !ready.length} className="btn-ornate is-solid mt-5 w-full">
              {go.isPending && <Spinner />} {paid.length ? `Continue to payment · ${rupees(total)}` : 'Confirm registration'}
            </button>
          </Panel>
        </div>
      </form>
    )
  }

  return (
    <>
    <PhoneHero eyebrow="Registration" title={step === 'done' ? 'All set' : step === 'pay' ? 'One payment' : 'Your cart'} />
    <div className="mx-auto w-full max-w-6xl px-4 pt-28 pb-24 max-md:pt-0 sm:px-8">
      {header}
      {body}
    </div>
    </>
  )
}

/** Create a team (optionally named) or join one with a code, for one team event in the cart. */
function TeamPicker({ event, team, error, onChange }: { event: CEvent; team: CartTeam; error?: string; onChange: (t: Partial<CartTeam>) => void }) {
  const id = `team-${event.event_id}`
  return (
    <div className="mt-4 border-t border-blood-700/30 pt-4">
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={`Team for ${event.name}`}>
        {(
          [
            ['create', Users, 'Create a team'],
            ['join', UserPlus, 'Join a team'],
          ] as const
        ).map(([m, Icon, t]) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={team.mode === m}
            onClick={() => onChange({ mode: m })}
            className={cn('flex min-h-11 items-center gap-2 rounded-lg border px-2 py-2 text-left text-sm transition sm:min-h-0 sm:px-3 [&>svg]:shrink-0', team.mode === m ? 'border-blood-500/70 bg-blood-900/50 text-parchment-50' : 'border-white/10 bg-ink-950/60 text-parchment-300 hover:border-blood-500/40')}
          >
            <Icon className="size-4" aria-hidden /> {t}
          </button>
        ))}
      </div>
      {team.mode === 'create' ? (
        <input id={id} className="field mt-3" maxLength={120} placeholder="Team name (optional, you can change it later)" aria-label={`Team name for ${event.name}`} value={team.name} onChange={(e) => onChange({ name: e.target.value })} />
      ) : (
        <>
          <input
            id={id}
            className="field mt-3 font-mono tracking-[0.3em] uppercase"
            maxLength={7}
            placeholder="JOIN CODE"
            autoComplete="off"
            aria-label={`Join code for ${event.name}`}
            aria-invalid={!!error}
            value={team.code}
            onChange={(e) => onChange({ code: e.target.value.toUpperCase() })}
          />
          <p className="mt-1.5 text-xs text-parchment-400">{fee(event) > 0 ? "No charge for you: your leader's payment covers the whole team." : 'Enter the code your leader shared.'}</p>
        </>
      )}
      {error && <p className="mt-1.5 text-sm text-blood-300">{error}</p>}
    </div>
  )
}

/** One line per event: confirmed (free), or submitted and waiting for the payment check. */
function DoneView({ results, onProfile }: { results: (LineResult & { pendingPayment?: boolean })[]; onProfile: () => void }) {
  const { user } = useAuth()
  const anyPaid = results.some((r) => r.pendingPayment)
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-3">
        {results.map((r) => {
          const leader = r.team && r.team.leader_id === user?.id
          const Icon = !r.ok ? XCircle : r.pendingPayment ? Hourglass : CheckCircle2
          return (
            <Panel key={r.event.event_id} className="!p-4 sm:!p-5">
              <div className="flex items-start gap-4">
                <Icon className={cn('mt-0.5 size-6 shrink-0', !r.ok ? 'text-blood-300' : r.pendingPayment ? 'text-amber-300' : 'text-emerald-300')} aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg tracking-[0.03em] text-parchment-50 uppercase">{r.event.name}</p>
                  <p className="text-sm text-parchment-300">{!r.ok ? 'Not registered' : r.pendingPayment ? 'Payment submitted, confirmed once verified' : 'Registered'}</p>
                  {r.error && <p className="mt-2 rounded-lg border border-amber-400/40 bg-amber-900/20 p-2.5 text-sm text-amber-200">{r.error}</p>}
                  {r.team && (
                    <div className="mt-3">
                      <p className="flex items-center gap-1.5 text-sm text-parchment-200">
                        {leader && <Crown className="size-3.5 text-gold-400" aria-label="You lead this team" />}
                        {isDefaultTeamName(r.team.name) ? 'Unnamed team' : r.team.name} · {r.team.members_count} of {r.team.max_team_size}
                      </p>
                      {leader && r.team.members_count < r.team.max_team_size && (
                        <div className="mt-2">
                          <p className="mb-1.5 text-xs text-parchment-400">Teammates join with this code (no payment for them):</p>
                          <JoinCode code={r.team.join_code} />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </Panel>
          )
        })}
      </div>
      <Panel className="h-fit text-center">
        <CheckCircle2 className="mx-auto size-12 text-emerald-300" aria-hidden />
        <p className="mt-3 font-display text-xl text-parchment-50">{anyPaid ? 'Payment submitted' : "You're registered"}</p>
        <p className="mt-2 text-sm text-parchment-300">{anyPaid ? 'The team checks your payment, usually within a day. Your profile shows each event as it is confirmed.' : 'Everything is on your profile.'}</p>
        <button className="btn-ornate is-solid mt-6 w-full" onClick={onProfile}>
          View my events
        </button>
        <Link to="/events" className="btn btn-ghost mt-3 w-full">
          Browse more events
        </Link>
      </Panel>
    </div>
  )
}
