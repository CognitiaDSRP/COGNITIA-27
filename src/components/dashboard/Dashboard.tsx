import { useId, useState, type ReactNode } from 'react'
import { cleanJoinCode } from '../../utils/joinCode'
import { clearPendingOrder, unpaidOrders } from '../../utils/pendingOrders'
import { CEREMONIES as SCHEDULE_CEREMONIES } from '../../data/content'
import { Link } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, BedDouble, University, CalendarDays, Check, ChevronRight, Copy, Crown, Flame, GraduationCap, Hourglass, IdCard, Link2, Pencil, Plus, ReceiptText, Ticket, Trophy, Users, X } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useFacilities, useMyPayments, useMyStays } from '../../hooks/queries'
import { usePhone } from '../../hooks/usePhone'
import { displayName, fee, isAdmin, isDefaultTeamName, schoolShort, teamEditable, yearLabel, type MyEntry } from '../../services/account'
import { ApiError, catalyst } from '../../services/catalyst'
import { categoryMeta } from '../../config/categories'
import { IMG } from '../../config/images'
import { cn, fmtDate, fmtTime, rupees } from '../../utils/format'
import { Modal, Spinner } from '../common/UI'

/*
 * The participant's area, in the form of Pratik's reference:
 *   left:  "Your Cognitia Journey", a glowing road with a banner for each event, in date order
 *   right: the pass header (moonlit art), three info tiles, then Teams and Payments done
 * Crimson hairline cards and Cinzel headings as on the event cards; gold for the pass and its buttons.
 */

export type ProfileTab = 'dashboard' | 'events' | 'stays' | 'payments' | 'account'

/** A compact card: the event card's crimson hairline and fill. */
export function Panel({ children, className, id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={cn('relative scroll-mt-28 overflow-hidden rounded-xl border border-blood-700/45 bg-gradient-to-b from-blood-900/30 via-ink-900/90 to-ink-950/95 shadow-[inset_0_1px_0_rgb(255_107_118/.08)]', className)}>
      {children}
    </section>
  )
}

/** Card heading with a gold line icon, a Cinzel title and a one-line note, as in the reference. */
export function CardHead({ icon: Icon, title, note, action }: { icon: typeof Users; title: string; note?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-start gap-3 px-4 pt-4 sm:px-5">
      <Icon className="mt-0.5 size-7 shrink-0 text-gold-300/90" strokeWidth={1.25} aria-hidden />
      <div className="min-w-0 flex-1">
        <h2 className="font-display text-[1.02rem] tracking-[0.06em] text-parchment-50 uppercase">{title}</h2>
        {note && <p className="mt-0.5 text-[0.82rem] leading-snug text-parchment-400">{note}</p>}
      </div>
      {action}
    </div>
  )
}

const tinyLabel = 'font-display text-[0.58rem] font-semibold tracking-[0.2em] text-parchment-400 uppercase'
export const textLink = 'inline-flex items-center gap-1 font-display text-[0.62rem] font-semibold tracking-[0.16em] text-gold-300 uppercase transition hover:text-parchment-50'
/** The reference's gold buttons: solid for the main action, outline for the second. */
const btnGold = 'btn border border-gold-300/70 bg-gradient-to-b from-gold-300 to-gold-500 !text-ink-950 shadow-[0_8px_22px_-10px_rgb(240_200_115/.8)] hover:from-gold-200 hover:to-gold-400'
const btnGoldLine = 'btn border border-gold-400/60 bg-ink-950/40 text-gold-200 hover:border-gold-300 hover:bg-gold-400/10 hover:text-gold-100'

export function CopyCode({ code, big }: { code: string; big?: boolean }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        navigator.clipboard?.writeText(code)
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
      }}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border border-gold-400/50 bg-ink-950/80 font-mono tracking-[0.14em] text-gold-100 transition hover:border-gold-300',
        big ? 'px-3 py-1.5 text-base' : 'px-2 py-0.5 text-[0.72rem]',
      )}
      aria-label={`Copy team code ${code}`}
    >
      {copied ? <Check className="size-3 text-emerald-300" aria-hidden /> : null}
      {big ? code : (
        <>
          <span className="font-body text-[0.7rem] tracking-normal text-parchment-300">Team:</span> {code}
        </>
      )}
      {big && !copied && <Copy className="size-3 text-parchment-400" aria-hidden />}
    </button>
  )
}

/** The one thing an entry needs next, if anything. */
type Action = { label: string; urgent?: boolean }
export function nextAction(entry: MyEntry): Action | null {
  const t = entry.team
  const status = entry.registration.registration_status
  const editable = teamEditable(entry.event) && !entry.teamLocked
  if (status === 'rejected') return { label: 'Payment rejected · fix it', urgent: true }
  if (t && entry.isLeader && editable && !t.is_valid && t.join_code) return { label: `Needs ${Math.max(t.min_team_size - t.members_count, 1)} more · share code`, urgent: true }
  if (t && entry.isLeader && editable && isDefaultTeamName(t.name)) return { label: 'Name your team', urgent: true }
  return null
}

/* ---------- the journey ---------- */

const sameDay = (a: string, b: string) => new Date(a).toDateString() === new Date(b).toDateString()
const dayMonth = (iso: string) => fmtDate(iso, { day: 'numeric', month: 'short' })
export function when(e: { start_time: string | null; end_time: string | null }) {
  if (!e.start_time) return 'Date to be announced'
  const start = `${dayMonth(e.start_time)} · ${fmtTime(e.start_time)}`
  if (!e.end_time) return start
  return sameDay(e.start_time, e.end_time) ? `${start} – ${fmtTime(e.end_time)}` : `${start} – ${dayMonth(e.end_time)}, ${fmtTime(e.end_time)}`
}

type Kind = 'live' | 'pending' | 'past' | 'finale' | 'ceremony'

/** A hanging banner on a crossbar, with the event's icon and a glowing waypoint under its tip. */
export function Pennant({ icon: Icon, kind, small, className }: { icon: typeof Users; kind: Kind; small?: boolean; className?: string }) {
  const id = useId().replace(/:/g, '')
  const w = small ? 46 : 60
  const h = small ? 64 : 84
  const finale = kind === 'finale'
  return (
    <div className={cn('relative shrink-0', kind === 'past' && 'opacity-55 saturate-50', className)} style={{ width: w, height: h + 18 }} aria-hidden>
      <svg viewBox="0 0 60 84" width={w} height={h} className="drop-shadow-[0_10px_18px_rgb(0_0_0/.7)]">
        <defs>
          <linearGradient id={`b${id}`} x1="0" y1="0" x2="0" y2="1">
            {finale ? (
              <>
                <stop offset="0" stopColor="#2a1512" />
                <stop offset="1" stopColor="#0b0606" />
              </>
            ) : kind === 'ceremony' ? (
              <>
                <stop offset="0" stopColor="#5a3a16" />
                <stop offset=".6" stopColor="#2a1512" />
                <stop offset="1" stopColor="#140a09" />
              </>
            ) : (
              <>
                <stop offset="0" stopColor="#b00d1d" />
                <stop offset=".55" stopColor="#6b0812" />
                <stop offset="1" stopColor="#2b0307" />
              </>
            )}
          </linearGradient>
          <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#9a6b2a" />
            <stop offset=".5" stopColor="#f6dca0" />
            <stop offset="1" stopColor="#9a6b2a" />
          </linearGradient>
        </defs>
        {/* finial and crossbar */}
        <path d="M30 0 L32.4 4 L30 6 L27.6 4 Z" fill={`url(#g${id})`} />
        <rect x="3" y="5.5" width="54" height="3" rx="1.5" fill={`url(#g${id})`} />
        <circle cx="3.5" cy="7" r="2.6" fill="#c08a3e" />
        <circle cx="56.5" cy="7" r="2.6" fill="#c08a3e" />
        {/* banner with a swallow tip */}
        <path d="M8 8.5 H52 V60 L30 79 L8 60 Z" fill={`url(#b${id})`} stroke={`url(#g${id})`} strokeWidth="1.3" strokeDasharray={finale ? '3 3' : undefined} />
        <path d="M12 12 H48 V58.2 L30 73.6 L12 58.2 Z" fill="none" stroke="#f0c873" strokeOpacity=".28" strokeWidth=".8" />
      </svg>
      <Icon className={cn('absolute left-1/2 -translate-x-1/2 text-gold-200 drop-shadow-[0_1px_2px_rgb(0_0_0/.8)]', small ? 'top-[18px] size-[18px]' : 'top-[24px] size-6')} strokeWidth={1.5} />
      {/* the waypoint on the road */}
      <span
        className={cn(
          'absolute bottom-0 left-1/2 size-3 -translate-x-1/2 rounded-full',
          kind === 'pending' ? 'animate-pulse bg-amber-300 shadow-[0_0_14px_4px_rgb(252_211_77/.55)]' : finale ? 'border border-gold-300/70 bg-ink-950' : 'bg-gold-100 shadow-[0_0_14px_5px_rgb(240_200_115/.6)]',
        )}
      />
    </div>
  )
}

/** The winding road behind the banners: a smooth S through each waypoint, fading at both ends. */
function Road({ points, width, height }: { points: [number, number][]; width: number; height: number }) {
  const id = useId().replace(/:/g, '')
  if (!points.length) return null
  const k = 44
  const tan = (i: number) => (i % 2 ? -1 : 1) * 120
  const [x0, y0] = points[0]
  let d = `M ${x0 + 34} ${y0 - 46} C ${x0 + 30} ${y0 - 30}, ${x0 - tan(0) * 0.3} ${y0 - 14}, ${x0} ${y0}`
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, ay] = points[i]
    const [bx, by] = points[i + 1]
    d += ` C ${ax + tan(i)} ${ay + k}, ${bx - tan(i + 1)} ${by - k}, ${bx} ${by}`
  }
  const [xl, yl] = points[points.length - 1]
  const tl = tan(points.length - 1)
  d += ` C ${xl + tl * 0.3} ${yl + 14}, ${xl + tl * 0.3} ${yl + 30}, ${xl + tl * 0.28} ${yl + 46}`
  return (
    <svg className="pointer-events-none absolute top-0 left-0 overflow-visible" width={width} height={height} aria-hidden>
      <defs>
        <linearGradient id={`f${id}`} x1="0" y1={points[0][1] - 50} x2="0" y2={points[points.length - 1][1] + 50} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset={Math.min(14 / height, 0.1)} stopColor="#fff" stopOpacity="1" />
          <stop offset={Math.max(1 - 14 / height, 0.9)} stopColor="#fff" stopOpacity="1" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={`m${id}`} maskUnits="userSpaceOnUse" x="-200" y="-50" width={width + 400} height={height + 200}>
          <rect x="-200" y="-50" width={width + 400} height={height + 200} fill={`url(#f${id})`} />
        </mask>
        <filter id={`glow${id}`} x="-50%" y="-10%" width="200%" height="120%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
      </defs>
      <g mask={`url(#m${id})`} fill="none" strokeLinecap="round">
        <path d={d} stroke="#f0a64a" strokeOpacity=".32" strokeWidth="44" filter={`url(#glow${id})`} />
        <path d={d} stroke="#2a1512" strokeWidth="28" />
        <path d={d} stroke="#a8743f" strokeOpacity=".7" strokeWidth="22" />
        <path d={d} stroke="#f0c873" strokeOpacity=".35" strokeWidth="10" filter={`url(#glow${id})`} />
        <path d={d} stroke="#fff3d6" strokeOpacity=".45" strokeWidth="1.2" strokeDasharray="2 10" />
      </g>
    </svg>
  )
}

/** The two ceremonies every participant's road starts and ends with. Their times come from the fest schedule
 *  (src/data/content.ts, which follows FEST.startDate), so they move when the fest dates change. */
const FEST_OPENING = SCHEDULE_CEREMONIES.find((c) => c.id === 's1')!
const FEST_CLOSING = SCHEDULE_CEREMONIES.find((c) => c.id === 's4')!
export const CEREMONIES = {
  open: { name: 'Inauguration Ceremony', note: 'Day 1 · Cognitia ’27 opens', start_time: FEST_OPENING.start, end_time: null as string | null },
  close: { name: 'Closing Ceremony', note: 'Day 3 · results and farewell', start_time: FEST_CLOSING.start, end_time: null as string | null },
}

type Stop = { type: 'ceremony'; c: (typeof CEREMONIES)['open']; icon: typeof Users } | { type: 'event'; entry: MyEntry } | { type: 'add' }

/** "Your Cognitia Journey": Inauguration, then every event you registered for in date order, then Closing,
 *  one banner per stop at an even spacing, with the road running through all of them. */
export function Journey({ entries, loading, hot, onOpen }: { entries: MyEntry[]; loading?: boolean; hot?: number | null; onOpen: (id: number) => void }) {
  const phone = usePhone()
  const ROW = 140
  const PW = phone ? 46 : 60
  const PH = (phone ? 64 : 84) + 18
  const offsets = phone ? [30, 4, 38, 12] : [120, 36, 140, 60]
  const now = Date.now()
  const time = (e: MyEntry) => (e.event.start_time ? Date.parse(e.event.start_time) : Infinity)
  const sorted = [...entries].sort((a, b) => time(a) - time(b))
  const stops: Stop[] = [
    { type: 'ceremony', c: CEREMONIES.open, icon: Flame },
    ...(sorted.length ? sorted.map((entry) => ({ type: 'event' as const, entry })) : [{ type: 'add' as const }]),
    { type: 'ceremony', c: CEREMONIES.close, icon: Trophy },
  ]
  const pennantTop = (ROW - PH) / 2
  const points: [number, number][] = stops.map((_, i) => [offsets[i % 4] + PW / 2, i * ROW + pennantTop + PH - 6])
  const cardCls = 'group relative z-10 -ml-1.5 min-w-0 flex-1 rounded-lg border px-3.5 py-2.5 text-left shadow-[0_14px_30px_-18px_rgb(0_0_0/.9)] backdrop-blur-[2px] transition sm:max-w-[25rem] sm:px-4 sm:py-3'
  const titleCls = 'line-clamp-2 font-display text-[0.92rem] leading-tight tracking-[0.04em] uppercase sm:text-[1.02rem]'

  return (
    <div>
      <header className="text-center lg:pr-8">
        <h1 className="page-title text-xl sm:text-3xl">Your Cognitia journey</h1>
        <p className="mt-2 flex items-center justify-center gap-3 font-display text-[0.62rem] tracking-[0.4em] text-gold-300 uppercase">
          <span className="h-px w-10 bg-gradient-to-r from-transparent to-gold-400/70" aria-hidden />
          The road ahead
          <span className="h-px w-10 bg-gradient-to-l from-transparent to-gold-400/70" aria-hidden />
        </p>
      </header>

      {loading ? (
        <div className="mt-8 grid gap-6">
          <div className="skeleton h-24 rounded-xl" />
          <div className="skeleton h-24 rounded-xl" />
        </div>
      ) : (
        <>
          <ol className="relative mt-6" style={{ height: stops.length * ROW }}>
            <Road points={points} width={offsets.reduce((a, b) => Math.max(a, b)) + PW + 80} height={stops.length * ROW} />
            {stops.map((stop, i) => {
              const spacer = <span className="shrink-0" style={{ width: offsets[i % 4] }} aria-hidden />

              if (stop.type === 'ceremony') {
                const c = stop.c
                const past = Date.parse(c.start_time) + 3 * 3600e3 < now
                return (
                  <li key={c.name} className="relative flex items-center" style={{ height: ROW }}>
                    {spacer}
                    <Pennant icon={stop.icon} kind={past ? 'past' : 'ceremony'} small={phone} className="relative z-20" />
                    <Link to="/schedule" className={cn(cardCls, 'border-gold-500/40 bg-gradient-to-r from-[#2a1a0e]/95 via-ink-950/90 to-ink-950/70 hover:border-gold-300/70')}>
                      <span className={cn(titleCls, 'text-gold-100')}>{c.name}</span>
                      <span className="mt-0.5 block truncate text-[0.78rem] text-parchment-400">{c.note}</span>
                      <span className="mt-1.5 flex items-center gap-2 border-t border-gold-500/20 pt-1.5 text-[0.78rem] text-parchment-200">
                        <CalendarDays className="size-3.5 shrink-0 text-gold-400/80" aria-hidden />
                        <span className="truncate">{when(c)}</span>
                        <ChevronRight className="ml-auto size-3.5 shrink-0 text-parchment-500 transition group-hover:translate-x-0.5 group-hover:text-gold-300" aria-hidden />
                      </span>
                    </Link>
                  </li>
                )
              }

              if (stop.type === 'add') {
                return (
                  <li key="add" className="relative flex items-center" style={{ height: ROW }}>
                    {spacer}
                    <Pennant icon={Plus} kind="finale" small={phone} className="relative z-20" />
                    <Link to="/events" className={cn(cardCls, 'border-dashed border-gold-400/40 bg-ink-950/70 hover:border-gold-300')}>
                      <span className={cn(titleCls, 'text-gold-200')}>Pick your first event</span>
                      <span className="mt-0.5 flex items-center gap-1 text-[0.78rem] text-parchment-400">
                        It joins your road here, by its date
                        <ArrowRight className="size-3 transition group-hover:translate-x-0.5" aria-hidden />
                      </span>
                    </Link>
                  </li>
                )
              }

              const entry = stop.entry
              const e = entry.event
              const status = entry.registration.registration_status
              const past = !!e.start_time && Date.parse(e.end_time || e.start_time) < now
              const act = nextAction(entry)
              const kind: Kind = past ? 'past' : status === 'verified' && !act ? 'live' : 'pending'
              const meta = categoryMeta(e.category)
              const code = entry.team?.join_code
              return (
                <li key={e.event_id} id={`event-card-${e.event_id}`} className="relative flex scroll-mt-32 items-center" style={{ height: ROW }}>
                  {spacer}
                  <Pennant icon={meta.icon} kind={kind} small={phone} className="relative z-20" />
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => onOpen(e.event_id)}
                    onKeyDown={(k) => k.target === k.currentTarget && (k.key === 'Enter' || k.key === ' ') && (k.preventDefault(), onOpen(e.event_id))}
                    className={cn(
                      cardCls,
                      'cursor-pointer bg-gradient-to-r from-ink-900/95 via-ink-950/90 to-ink-950/70',
                      hot === e.event_id ? 'border-gold-300/70 shadow-[0_0_0_3px_rgb(240_200_115/.15)]' : 'border-blood-700/50 hover:border-gold-400/50',
                    )}
                    aria-label={`${e.name}: open team and details`}
                  >
                    <span className="flex items-start justify-between gap-2">
                      <span className="min-w-0">
                        <span className={cn(titleCls, 'text-parchment-50')}>{e.name}</span>
                        <span className="mt-0.5 block truncate text-[0.78rem] text-parchment-400">
                          {meta.label}
                          {entry.team ? ` · ${isDefaultTeamName(entry.team.name) ? 'unnamed team' : entry.team.name} ${entry.team.members_count}/${entry.team.max_team_size}` : ' · solo'}
                        </span>
                      </span>
                      {code && (
                        <span className="hidden shrink-0 sm:block">
                          <CopyCode code={code} />
                        </span>
                      )}
                    </span>
                    <span className="mt-1.5 flex items-center gap-2 border-t border-blood-700/30 pt-1.5 text-[0.78rem] text-parchment-200">
                      <CalendarDays className="size-3.5 shrink-0 text-gold-400/80" aria-hidden />
                      <span className="truncate">{when(e)}</span>
                    </span>
                    <span className={cn('mt-1 flex items-center gap-1.5 text-[0.72rem]', act ? 'text-amber-300' : past ? 'text-parchment-500' : status === 'verified' ? 'text-emerald-300' : 'text-amber-300')}>
                      <span className="size-1.5 shrink-0 rounded-full bg-current" aria-hidden />
                      <span className="truncate">{act ? act.label : past ? 'Done' : status === 'verified' ? 'Confirmed' : 'Payment being verified'}</span>
                      <ChevronRight className="ml-auto size-3.5 shrink-0 text-parchment-500 transition group-hover:translate-x-0.5 group-hover:text-gold-300" aria-hidden />
                    </span>
                  </div>
                </li>
              )
            })}
          </ol>
          {sorted.length > 0 && (
            <div className="mt-4 flex justify-center lg:pr-8">
              <Link to="/events" className={cn(btnGoldLine, '!min-h-9 !px-4')}>
                <Plus className="size-3.5" aria-hidden /> Add another event
              </Link>
            </div>
          )}
        </>
      )}
    </div>
  )
}

/* ---------- pass, tiles ---------- */

/** The pass header: initials, name and email over the moonlit art, with Edit profile. */
export function PassHeader({ onEdit, onSignOut }: { onEdit: () => void; onSignOut: () => void }) {
  const { user } = useAuth()
  const u = user!
  const initials = displayName(u)
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
  return (
    <article className="relative isolate overflow-hidden rounded-xl border border-gold-500/40 bg-ink-950 shadow-[inset_0_1px_0_rgb(240_200_115/.15),0_30px_60px_-30px_rgb(0_0_0/.9)]">
      <img src={IMG.sponsors.backdrop} alt="" className="absolute inset-y-0 right-0 -z-10 h-full w-[78%] object-cover object-[62%_38%] opacity-60 [mask-image:linear-gradient(to_right,transparent,black_45%)]" />
      <span className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#0b0606_30%,rgb(43_3_7/.55)_65%,rgb(11_6_6/.35))]" aria-hidden />
      <span className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-gold-300/70 to-transparent" aria-hidden />
      <div className="flex flex-wrap items-center gap-4 p-4 sm:flex-nowrap sm:gap-5 sm:p-6">
        <span className="relative grid size-16 shrink-0 place-items-center rounded-xl border border-gold-400/60 bg-ink-950/90 font-display text-2xl text-parchment-50 shadow-[0_0_0_4px_rgb(130_10_22/.25)] sm:size-[4.5rem] sm:text-[1.7rem]">
          {initials}
          <span className="absolute -right-1 -bottom-1 size-3.5 rounded-full border-2 border-ink-950 bg-emerald-400" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 font-display text-[0.62rem] font-semibold tracking-[0.26em] text-gold-300 uppercase">
            <Ticket className="size-3" aria-hidden /> Cognitia ’27 {isAdmin(u) ? 'organiser' : ''} pass
          </p>
          <h2 className="mt-1 truncate font-display text-[1.45rem] leading-tight tracking-[0.04em] text-parchment-50 uppercase sm:text-[1.85rem]">{displayName(u)}</h2>
          <p className="truncate text-sm text-parchment-300">{u.email}</p>
        </div>
        <div className="flex w-full items-center gap-3 sm:w-auto sm:flex-col sm:items-end">
          <button onClick={onEdit} className={cn(btnGold, '!min-h-10 max-sm:flex-1')}>
            <Pencil className="size-3.5" aria-hidden /> Edit profile
          </button>
          <span className="flex items-center gap-3 text-xs">
            {isAdmin(u) && (
              <Link to="/admin" className={textLink}>
                Admin desk
              </Link>
            )}
            <button onClick={onSignOut} className="text-parchment-400 transition hover:text-blood-300">
              Sign out
            </button>
          </span>
        </div>
      </div>
    </article>
  )
}

/** Institution, branch and roll number, as three small tiles. */
export function InfoTiles() {
  const { user } = useAuth()
  const u = user!
  const tiles: [typeof Users, string, string, string | null][] = [
    [University, 'Institution', 'LPU', u.year_of_study ? yearLabel(u.year_of_study) : null],
    [GraduationCap, 'School', u.school_name ? schoolShort(u.school_name) : '—', null],
    [IdCard, 'Roll no', u.university_id || '—', u.phone_number || null],
  ]
  return (
    <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
      {tiles.map(([Icon, label, value, sub]) => (
        <div key={label} className="flex min-w-0 items-center gap-3 rounded-xl border border-blood-700/45 bg-gradient-to-b from-blood-900/25 to-ink-950/90 px-3 py-3 max-sm:flex-col max-sm:items-start max-sm:gap-1.5 sm:px-4">
          <Icon className="size-7 shrink-0 text-gold-300/85 max-sm:size-5" strokeWidth={1.25} aria-hidden />
          <div className="min-w-0">
            <p className={cn(tinyLabel, 'max-sm:text-[0.5rem] max-sm:tracking-[0.14em]')}>{label}</p>
            <p title={value} className={cn('text-parchment-50', value.length > 14 ? 'line-clamp-2 pt-0.5 text-[0.86rem] leading-snug max-sm:text-[0.74rem]' : 'truncate font-display text-[1.05rem] tracking-[0.03em] max-sm:text-[0.9rem]')}>{value}</p>
            {sub && <p className="truncate text-[0.7rem] text-parchment-400">{sub}</p>}
          </div>
        </div>
      ))}
    </div>
  )
}

/* ---------- teams ---------- */

/** Teams: manage yours (one tap if you have one team, a short list if more), or join with a code. */
export function TeamsCard({ entries, onManage }: { entries: MyEntry[]; onManage: (id: number) => void }) {
  const teams = entries.filter((e) => e.team)
  const [picking, setPicking] = useState(false)
  const [joining, setJoining] = useState(false)
  const needs = teams.filter((e) => nextAction(e)).length
  return (
    <Panel id="teams" className="flex flex-col">
      {/* a faded banner in the corner, like the reference */}
      <div className="pointer-events-none absolute top-16 right-1 opacity-15" aria-hidden>
        <Pennant icon={Crown} kind="live" />
      </div>
      <CardHead
        icon={Users}
        title="Teams"
        note={
          teams.length ? (
            <>
              {teams.length} team{teams.length === 1 ? '' : 's'}
              {needs ? <span className="text-amber-300"> · {needs} need{needs === 1 ? 's' : ''} you</span> : ' · all set'}
            </>
          ) : (
            'Manage your team or join an existing team.'
          )
        }
      />
      {teams.length > 0 && (
        <ul className="relative mx-4 mt-3 grid gap-1.5 sm:mx-5">
          {teams.slice(0, 3).map((e) => {
            const act = nextAction(e)
            return (
              <li key={e.event.event_id}>
                <button type="button" onClick={() => onManage(e.event.event_id)} className="flex w-full items-center gap-2 rounded-md border border-blood-700/35 bg-ink-950/60 px-2.5 py-1.5 text-left text-[0.8rem] transition hover:border-gold-400/50">
                  {e.isLeader ? <Crown className="size-3 shrink-0 text-gold-400" aria-label="You lead" /> : <Users className="size-3 shrink-0 text-parchment-400" aria-hidden />}
                  <span className="min-w-0 flex-1 truncate text-parchment-100">
                    {isDefaultTeamName(e.team!.name) ? 'Unnamed team' : e.team!.name}
                    <span className="text-parchment-500"> · {e.event.name}</span>
                  </span>
                  <span className={cn('shrink-0 text-[0.72rem]', act ? 'text-amber-300' : 'text-parchment-400')}>
                    {e.team!.members_count}/{e.team!.max_team_size}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <div className="relative mt-auto grid gap-2.5 px-4 pt-4 pb-4 sm:px-5 sm:pb-5">
        <button
          type="button"
          disabled={!teams.length}
          onClick={() => (teams.length === 1 ? onManage(teams[0].event.event_id) : setPicking(true))}
          className={cn(btnGold, 'w-full justify-between !px-4')}
        >
          <span className="inline-flex items-center gap-2.5">
            <Users className="size-4" aria-hidden /> Manage team
          </span>
          <ChevronRight className="size-4" aria-hidden />
        </button>
        <button type="button" onClick={() => setJoining((v) => !v)} aria-expanded={joining} className={cn(btnGoldLine, 'w-full justify-between !px-4')}>
          <span className="inline-flex items-center gap-2.5">
            <Link2 className="size-4" aria-hidden /> Join team
          </span>
          <ChevronRight className={cn('size-4 transition', joining && 'rotate-90')} aria-hidden />
        </button>
        {joining && <JoinForm />}
      </div>

      <Modal open={picking} onClose={() => setPicking(false)} title="Your teams">
        <ul className="grid gap-2">
          {teams.map((e) => {
            const act = nextAction(e)
            return (
              <li key={e.event.event_id}>
                <button
                  type="button"
                  onClick={() => {
                    setPicking(false)
                    onManage(e.event.event_id)
                  }}
                  className="flex w-full items-center gap-3 rounded-lg border border-blood-700/45 bg-ink-950/60 px-3.5 py-3 text-left transition hover:border-gold-400/50"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display text-[0.9rem] tracking-[0.04em] text-parchment-50 uppercase">{e.event.name}</span>
                    <span className="block truncate text-xs text-parchment-400">
                      {e.isLeader && <Crown className="mr-1 inline size-3 text-gold-400" aria-label="You lead this team" />}
                      {isDefaultTeamName(e.team!.name) ? 'Unnamed team' : e.team!.name} · {e.team!.members_count}/{e.team!.max_team_size}
                      {act && <span className="text-amber-300"> · {act.label}</span>}
                    </span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-parchment-400" aria-hidden />
                </button>
              </li>
            )
          })}
        </ul>
      </Modal>
    </Panel>
  )
}

/** Join a teammate's team with their code. */
function JoinForm() {
  const [code, setCode] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [ok, setOk] = useState(false)
  const qc = useQueryClient()
  const join = useMutation({
    mutationFn: () => catalyst.teams.join(code.trim().toUpperCase()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['mine'] })
      setCode('')
      setOk(true)
    },
    onError: (e) => {
      const m = e instanceof ApiError ? e.message : 'Could not join.'
      setErr(
        /another team|already/i.test(m)
            ? 'You already have your own team for that event. Withdraw it from that event, then try again.'
            : m,
      )
    },
  })
  return (
    <form
      className="rounded-lg border border-blood-700/40 bg-ink-950/60 p-3"
      onSubmit={(e) => {
        e.preventDefault()
        setErr(null)
        setOk(false)
        if (!/^[A-HJ-NP-Z2-9]{7}$/.test(code.trim().toUpperCase())) return setErr('Join codes are 7 letters and digits, like A7K9M2P.')
        join.mutate()
      }}
    >
      <label htmlFor="join-code" className="text-[0.78rem] text-parchment-300">
        Enter the code your team leader shared. No payment: the leader's entry covers the team.
      </label>
      <div className="mt-2 flex gap-2">
        <input
          id="join-code"
          autoFocus
          className="field !py-2 font-mono tracking-[0.25em] uppercase"
          maxLength={16}
          value={code}
          onChange={(e) => setCode(cleanJoinCode(e.target.value))}
          placeholder="A7K9M2P"
          autoComplete="off"
          aria-invalid={!!err}
        />
        <button type="submit" disabled={join.isPending || !code.trim()} className={cn(btnGold, 'shrink-0 !px-4')}>
          {join.isPending ? <Spinner /> : 'Join'}
        </button>
      </div>
      {err && (
        <p role="alert" className="mt-2 text-xs text-blood-300">
          {err}
        </p>
      )}
      {ok && <p className="mt-2 text-xs text-emerald-300">You joined the team. It now shows on your journey.</p>}
    </form>
  )
}

/* ---------- unpaid orders ---------- */

/** Orders that were opened but never paid (the person left before submitting the proof): a reminder
 *  with the amount, the events and a button back to the payment step. Orders whose events are all
 *  registered by now are stale and are cleared. */
export function UnpaidOrders({ entries, loading }: { entries: MyEntry[]; loading: boolean }) {
  const { user } = useAuth()
  const [, rerender] = useState(0)
  if (loading || !user) return null
  const mine = new Set(entries.map((e) => e.event.event_id))
  const orders = unpaidOrders(user.id).filter((o) => {
    if (o.eventIds.length && o.eventIds.every((id) => mine.has(id))) {
      clearPendingOrder(o.key)
      return false
    }
    return true
  })
  if (!orders.length) return null
  return (
    <Panel className="border-amber-400/40 px-4 py-3.5 sm:px-5">
      <p className="flex items-center gap-2 font-display text-[0.8rem] tracking-[0.08em] text-amber-200 uppercase">
        <Hourglass className="size-4" aria-hidden /> {orders.length === 1 ? 'Payment not finished' : `${orders.length} payments not finished`}
      </p>
      <p className="mt-1 text-sm text-parchment-300">You started registering but didn't submit the payment proof, so you aren't registered yet.</p>
      <ul className="mt-3 grid gap-2">
        {orders.map((o) => {
          const to = o.fromCart ? '/cart' : `/events?e=${o.eventIds[0]}`
          return (
            <li key={o.key} className="flex items-center gap-3 rounded-lg border border-blood-700/40 bg-ink-950/50 px-3 py-2.5">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-parchment-100">{o.order.events.map((e) => e.name).join(', ')}</span>
                <span className="font-display text-parchment-50">{rupees(o.order.amount)}</span>
              </span>
              <Link to={to} className="btn-crimson inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold">
                Finish payment <ArrowRight className="size-3.5" aria-hidden />
              </Link>
              <button
                type="button"
                className="grid size-8 shrink-0 place-items-center rounded-full text-parchment-400 hover:bg-white/5 hover:text-parchment-100"
                aria-label="Dismiss this unpaid order"
                onClick={() => {
                  if (!window.confirm('Remove this unpaid order? If you already paid, finish it and submit the proof instead.')) return
                  clearPendingOrder(o.key)
                  rerender((n) => n + 1)
                }}
              >
                <X className="size-4" aria-hidden />
              </button>
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}

/* ---------- payments ---------- */

const PAY_STATE: Record<string, { label: string; tone: string; icon: typeof Check }> = {
  verified: { label: 'Verified', tone: 'text-emerald-300', icon: Check },
  rejected: { label: 'Rejected', tone: 'text-blood-300', icon: X },
  pending: { label: 'Pending', tone: 'text-amber-300', icon: Hourglass },
  awaiting_verification: { label: 'Being verified', tone: 'text-amber-300', icon: Hourglass },
}

/** Payments: each paid event with its entry fee and where its payment stands (verified, being verified,
 *  rejected); a teammate sees "Paid by leader" instead of the fee, since only the leader pays. The full
 *  ledger (UTRs, proofs) of the person's own payments is a click away. */
export function PaymentsCard({ entries }: { entries: MyEntry[] }) {
  const { data } = useMyPayments()
  const [ledger, setLedger] = useState(false)
  const pays = data ?? []
  const paid = entries.filter((e) => fee(e.event) > 0)
  const allVerified = paid.length > 0 && paid.every((e) => e.registration.registration_status === 'verified')
  return (
    <Panel id="payments" className="flex flex-col">
      <CardHead
        icon={ReceiptText}
        title={allVerified ? 'Payments done' : 'Payments'}
        note={allVerified ? 'Every entry fee is paid and verified.' : 'Your entry fees and where each payment stands.'}
      />
      <div className="mx-4 mt-4 overflow-hidden rounded-lg border border-blood-700/40 bg-ink-950/50 sm:mx-5">
        <div className="grid grid-cols-[1fr_auto_auto] gap-3 border-b border-blood-700/35 bg-blood-900/20 px-3.5 py-2">
          <span className={tinyLabel}>Event</span>
          <span className={cn(tinyLabel, 'text-right')}>Amount</span>
          <span className={cn(tinyLabel, 'text-right')}>Status</span>
        </div>
        {paid.length ? (
          <ul className="divide-y divide-blood-700/25">
            {paid.map((e) => {
              const s = PAY_STATE[e.registration.registration_status] ?? PAY_STATE.pending
              const byLeader = !!e.team && !e.isLeader
              return (
                <li key={e.event.event_id} className="grid grid-cols-[1fr_auto_auto] items-center gap-3 px-3.5 py-2.5 text-sm">
                  <span className="truncate text-parchment-100">{e.event.name}</span>
                  {byLeader ? (
                    <span className="text-right text-xs text-parchment-400">Paid by leader</span>
                  ) : (
                    <span className="text-right font-display text-parchment-50">{rupees(fee(e.event))}</span>
                  )}
                  <span className={cn('inline-flex items-center justify-end gap-1 text-xs whitespace-nowrap', s.tone)}>
                    <s.icon className="size-3.5" aria-hidden />
                    {s.label}
                  </span>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="px-3.5 py-3 text-sm text-parchment-400">No paid events yet.</p>
        )}
      </div>
      <div className="mt-auto flex justify-end px-4 py-3.5 sm:px-5">
        <button type="button" onClick={() => setLedger(true)} className={textLink}>
          View full ledger <ArrowRight className="size-3" aria-hidden />
        </button>
      </div>

      <Modal open={ledger} onClose={() => setLedger(false)} title="Payment ledger">
        {pays.length ? (
          <ul className="divide-y divide-blood-700/30">
            {pays.map((t) => {
              const s = PAY_STATE[t.order_status] ?? { label: t.order_status, tone: 'text-parchment-300', icon: Hourglass }
              return (
                <li key={t.transaction_id} className="flex items-center justify-between gap-3 py-3">
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className={cn('grid size-8 shrink-0 place-items-center rounded-full border border-current/30 bg-ink-950', s.tone)}>
                      <s.icon className="size-3.5" aria-hidden />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-mono text-[0.8rem] text-parchment-100">UTR {t.utr ?? '—'}</span>
                      <span className="text-xs text-parchment-400">
                        {fmtDate(t.timestamp, { day: 'numeric', month: 'short', year: 'numeric' })} · <span className={s.tone}>{s.label}</span>
                        {t.payment_image_url && (
                          <>
                            {' · '}
                            <a href={t.payment_image_url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-parchment-50">
                              proof
                            </a>
                          </>
                        )}
                      </span>
                    </span>
                  </span>
                  <span className="shrink-0 font-display text-parchment-50">{rupees(t.amount)}</span>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="text-sm text-parchment-400">No payments yet. They appear here once you pay for an event.</p>
        )}
      </Modal>
    </Panel>
  )
}

/* ---------- stays ---------- */

/** Hostel stays and meal passes, as one slim strip. */
export function StaysStrip() {
  const { data } = useMyStays()
  const facilities = useFacilities()
  const mine = (data ?? []).map((r) => facilities.data?.find((f) => f.id === r.facility_id)).filter((f) => !!f)
  return (
    <Panel id="stays" className="flex items-center gap-3 px-4 py-3 sm:px-5">
      <BedDouble className="size-6 shrink-0 text-gold-300/85" strokeWidth={1.25} aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="font-display text-[0.8rem] tracking-[0.08em] text-parchment-50 uppercase">Stay & meals</p>
        <p className="truncate text-[0.8rem] text-parchment-400">{mine.length ? mine.map((f) => `${f!.name} · ${f!.duration_days} day${f!.duration_days === 1 ? '' : 's'}`).join(', ') : 'Coming from outside campus? Book a hostel stay or a meal pass.'}</p>
      </div>
      <Link to="/stay" className={cn(textLink, 'shrink-0')}>
        {mine.length ? 'Manage' : 'Book'} <ArrowRight className="size-3" aria-hidden />
      </Link>
    </Panel>
  )
}

/* ---------- background ---------- */

const LEAF = 'M12 1.5 13.6 6.4 16.4 4.9 15.8 9.3 19.6 7.6 18.5 11.4 22.3 12 19 14.6 20.1 17 14.6 16.3 13 18.5 12.5 23 11.5 23 11 18.5 9.4 16.3 3.9 17 5 14.6 1.7 12 5.5 11.4 4.4 7.6 8.2 9.3 7.6 4.9 10.4 6.4Z'

/** A sprig of red maple leaves for the page corners. */
export function Maple({ className, flip }: { className?: string; flip?: boolean }) {
  const id = useId().replace(/:/g, '')
  const leaves: [number, number, number, number, number][] = [
    // x, y, size, rotation, opacity
    [10, 8, 46, -20, 1],
    [62, 4, 34, 25, 0.95],
    [36, 46, 40, 10, 0.9],
    [96, 30, 30, -35, 0.85],
    [4, 72, 32, 40, 0.8],
    [76, 66, 26, 5, 0.7],
    [128, 12, 22, 30, 0.6],
    [44, 98, 22, -15, 0.55],
    [150, 46, 16, 15, 0.4],
    [16, 128, 16, 60, 0.35],
  ]
  return (
    <svg viewBox="0 0 190 170" className={cn('pointer-events-none', flip && '-scale-x-100 -scale-y-100', className)} aria-hidden>
      <defs>
        <linearGradient id={`l${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff2b3b" />
          <stop offset=".55" stopColor="#b00d1d" />
          <stop offset="1" stopColor="#55060f" />
        </linearGradient>
      </defs>
      <path d="M0 0 C40 30 80 40 150 40 M40 30 C50 60 50 80 40 110 M90 38 C100 50 110 60 120 62" stroke="#2a1512" strokeWidth="2.5" fill="none" />
      {leaves.map(([x, y, s, r, o], i) => (
        <path key={i} d={LEAF} fill={`url(#l${id})`} opacity={o} transform={`translate(${x} ${y}) rotate(${r} ${s / 2} ${s / 2}) scale(${s / 24})`} />
      ))}
    </svg>
  )
}
