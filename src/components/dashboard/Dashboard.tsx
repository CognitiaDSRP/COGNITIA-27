import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, BedDouble, Check, Crown, Flag, Hourglass, IndianRupee, LayoutDashboard, Link2, LogOut, Pencil, Shield, Swords, UserRound, X, type LucideIcon } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useMyEntries, useMyPayments } from '../../hooks/queries'
import { CEREMONIES } from '../../data/content'
import { displayName, isAdmin, isDefaultTeamName, schoolShort, yearLabel, type MyEntry } from '../../services/account'
import { ParticipantSteps, participantSteps } from './ParticipantSteps'
import { ApiError, catalyst } from '../../services/catalyst'
import { categoryMeta } from '../../config/categories'
import { cn, fmtDate, fmtTime, rupees } from '../../utils/format'
import { CompleteProfile } from '../common/CompleteProfile'
import { Modal, Spinner } from '../common/UI'

/* The signed-in area: a side rail (who you are, where to go) and the chosen section beside it,
   each part in a carved panel: dark wine glass, a gold hairline along the top and gold corners. */

export type ProfileTab = 'dashboard' | 'events' | 'stays' | 'payments' | 'account'

const NAV: { id: ProfileTab; label: string; icon: LucideIcon }[] = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'events', label: 'My events', icon: Swords },
  { id: 'payments', label: 'Payments', icon: IndianRupee },
  { id: 'stays', label: 'Stays & passes', icon: BedDouble },
  { id: 'account', label: 'Account', icon: UserRound },
]

/** A carved panel: dark wine glass, a gold edge-light on top, small gold corners. */
export function Panel({ children, className, glow }: { children: ReactNode; className?: string; glow?: boolean }) {
  return (
    <div
      className={cn(
        'relative rounded-xl border border-[#e0b25c]/25 bg-[linear-gradient(160deg,rgba(46,20,15,.88),rgba(16,9,8,.94)_50%,rgba(12,7,7,.96))] shadow-[inset_0_1px_0_rgba(255,220,160,.07),0_28px_60px_-34px_rgba(0,0,0,.95)]',
        glow && 'shadow-[inset_0_1px_0_rgba(255,220,160,.07),0_0_50px_-22px_rgba(224,178,92,.45),0_28px_60px_-34px_rgba(0,0,0,.95)]',
        className,
      )}
    >
      <span className="pointer-events-none absolute inset-x-8 -top-px h-px bg-gradient-to-r from-transparent via-[#f0c873]/70 to-transparent" aria-hidden />
      {(['top-1.5 left-1.5 border-t border-l', 'top-1.5 right-1.5 border-t border-r', 'bottom-1.5 left-1.5 border-b border-l', 'bottom-1.5 right-1.5 border-b border-r'] as const).map((c) => (
        <span key={c} className={cn('pointer-events-none absolute size-2.5 border-[#e0b25c]/60', c)} aria-hidden />
      ))}
      {children}
    </div>
  )
}

const Eyebrow = ({ children, className }: { children: ReactNode; className?: string }) => (
  <p className={cn('font-display text-[0.6rem] tracking-[0.3em] text-[#e0b25c] uppercase', className)}>{children}</p>
)

function SideRail({ tab, onTab }: { tab: ProfileTab; onTab: (t: ProfileTab) => void }) {
  const { user, signOut } = useAuth()
  const { data: entries } = useMyEntries()
  const nav = useNavigate()
  const [editing, setEditing] = useState(false)
  const list = entries ?? []
  const initials = displayName(user!)
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
  const facts: [string, string][] = [
    ['University ID', user!.university_id ?? '—'],
    ['School', user!.school_name ? `CSE · ${schoolShort(user!.school_name)}` : '—'],
    ['Year', user!.year_of_study ? yearLabel(user!.year_of_study) : '—'],
    ['Phone', user!.phone_number ?? '—'],
  ]
  const stats: [string, number | string][] = [
    ['Events', list.length],
    ['Teams', list.filter((e) => e.team).length],
    ['Confirmed', `${list.filter((e) => e.registration.registration_status === 'verified').length}/${list.length}`],
  ]

  return (
    <aside className="min-w-0 lg:sticky lg:top-20 lg:self-start" aria-label="Your profile">
      <Panel className="p-4 lg:p-5">
      {/* identity */}
      <div className="flex items-center gap-4 lg:block">
        <div className="relative grid size-14 shrink-0 place-items-center rounded-full border border-[#e0b25c]/60 bg-[radial-gradient(circle_at_30%_25%,#3a1712,#0d0605)] font-serif text-xl text-[#f6ead2] shadow-[0_0_30px_-8px_rgba(224,178,92,.45)] lg:size-16 lg:text-2xl">
          {initials}
          <span className="absolute right-0 bottom-0 size-3 rounded-full border-2 border-[#120807] bg-emerald-400" aria-label="Signed in" />
        </div>
        <div className="min-w-0 lg:mt-3">
          <Eyebrow>Cognitia ’27 pass · {isAdmin(user!) ? 'Organiser' : 'Participant'}</Eyebrow>
          <p className="mt-1 truncate font-serif text-2xl leading-tight text-[#f6ead2]">{displayName(user!)}</p>
          <p className="truncate text-sm text-[#cbb994]">{user!.email}</p>
        </div>
      </div>

      <dl className="mt-4 hidden grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[0.82rem] lg:grid">
        {facts.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-[#a8977a]">{k}</dt>
            <dd className="truncate text-right text-[#f3e4c4]">{v}</dd>
          </div>
        ))}
      </dl>
      <button onClick={() => setEditing(true)} className="mt-3 hidden items-center gap-1.5 font-display text-[0.62rem] tracking-[0.2em] text-[#e0b25c] uppercase hover:text-[#f6d79a] lg:inline-flex">
        <Pencil className="size-3.5" aria-hidden /> Edit details
      </button>

      {/* counters */}
      <div className="mt-5 hidden grid-cols-3 border-y border-[#e0b25c]/20 py-3 text-center lg:grid">
        {stats.map(([k, v], i) => (
          <div key={k} className={cn(i > 0 && 'border-l border-[#e0b25c]/15')}>
            <p className="font-serif text-2xl leading-none text-[#f6ead2]">{v}</p>
            <p className="mt-1 font-display text-[0.55rem] tracking-[0.2em] text-[#a8977a] uppercase">{k}</p>
          </div>
        ))}
      </div>

      {/* navigation: a column on wide screens, a scrolling strip on phones */}
      <nav aria-label="Profile sections" className="mt-4 overflow-x-auto lg:overflow-visible">
        <ul className="flex gap-1 border-b border-[#e0b25c]/20 lg:flex-col lg:gap-0.5 lg:border-0">
          {NAV.map((n) => {
            const on = tab === n.id
            return (
              <li key={n.id} className="shrink-0">
                <button
                  onClick={() => onTab(n.id)}
                  aria-current={on ? 'page' : undefined}
                  className={cn(
                    'relative flex w-full items-center gap-3 px-3 py-2.5 font-display text-[0.7rem] tracking-[0.18em] uppercase transition lg:rounded-md lg:py-2',
                    on ? 'text-[#f6ead2] lg:bg-[linear-gradient(90deg,rgba(224,178,92,.16),transparent)]' : 'text-[#a8977a] hover:text-[#f3e4c4]',
                  )}
                >
                  {on && <motion.span layoutId="rail-mark" className="absolute inset-x-2 -bottom-px h-0.5 bg-[#e0b25c] lg:inset-x-auto lg:inset-y-1.5 lg:bottom-auto lg:left-0 lg:h-auto lg:w-0.5" aria-hidden />}
                  <n.icon className={cn('size-4', on ? 'text-[#e0b25c]' : '')} aria-hidden /> {n.label}
                </button>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="mt-4 hidden flex-col gap-2 border-t border-[#e0b25c]/15 pt-4 text-sm lg:flex">
        {isAdmin(user!) && (
          <Link to="/admin" className="inline-flex items-center gap-2 text-[#f3e4c4] hover:text-[#f6d79a]">
            <Shield className="size-4 text-[#e0b25c]" aria-hidden /> Open the admin desk
          </Link>
        )}
        <button
          onClick={() => {
            signOut()
            nav('/')
          }}
          className="inline-flex items-center gap-2 text-[#a8977a] hover:text-blood-300"
        >
          <LogOut className="size-4" aria-hidden /> Sign out
        </button>
      </div>

      </Panel>
      <Modal open={editing} onClose={() => setEditing(false)} title="Edit your details">
        <CompleteProfile submitLabel="Save" onDone={() => setEditing(false)} />
      </Modal>
    </aside>
  )
}

/** The whole signed-in area: backdrop, side rail and the page for the chosen section. */
export function ProfileShell({ tab, onTab, title, children }: { tab: ProfileTab; onTab: (t: ProfileTab) => void; title: string; children: ReactNode }) {
  return (
    <div className="relative isolate min-h-[100svh] overflow-hidden">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_55%_45%_at_80%_10%,rgba(120,40,20,.28),transparent_70%),radial-gradient(ellipse_45%_40%_at_10%_95%,rgba(110,10,20,.3),transparent_70%),linear-gradient(180deg,#140908,#0b0606)]" aria-hidden />
      <div className="mx-auto grid w-full max-w-[1400px] grid-cols-[minmax(0,1fr)] gap-6 px-4 pt-20 pb-10 sm:px-8 lg:grid-cols-[270px_minmax(0,1fr)] lg:gap-6 lg:px-12">
        <SideRail tab={tab} onTab={onTab} />
        <section aria-label="Profile section" className="min-w-0">
          <h1 className="sr-only">{title}</h1>
          {children}
        </section>
      </div>
    </div>
  )
}

/* ---------- overview ---------- */

interface Milestone {
  key: string
  title: string
  subtitle?: string
  when: string
  icon: LucideIcon
  badge?: string
  to?: string
  ceremony?: boolean
}

function Journey({ entries }: { entries: MyEntry[] }) {
  const open = CEREMONIES.find((c) => /opening/i.test(c.title))
  const close = CEREMONIES.find((c) => /closing/i.test(c.title))
  const day = (d: string) => fmtDate(d, { day: 'numeric', month: 'short' })
  const items: Milestone[] = []
  if (open) items.push({ key: 'open', title: 'Inauguration Ceremony', when: `${day(open.start)} · ${fmtTime(open.start)}`, icon: Flag, ceremony: true })
  for (const e of entries) {
    const ev = e.event
    items.push({
      key: `e${ev.event_id}`,
      title: ev.name,
      subtitle: categoryMeta(ev.category).label,
      when: ev.start_time ? `${day(ev.start_time)}, ${fmtTime(ev.start_time)}${ev.end_time ? ` – ${day(ev.end_time)}, ${fmtTime(ev.end_time)}` : ''}` : 'Date to be announced',
      icon: categoryMeta(ev.category).icon,
      badge: e.team ? (e.isLeader && e.team.join_code ? `Code ${e.team.join_code}` : isDefaultTeamName(e.team.name) ? 'In a team' : (e.team.name ?? undefined)) : undefined,
      to: `/profile?tab=events&event=${ev.event_id}`,
    })
  }
  if (close) items.push({ key: 'close', title: 'Closing Ceremony', when: `${day(close.start)} · ${fmtTime(close.start)}`, icon: Crown, ceremony: true })

  return (
    <section aria-labelledby="journey-h">
      <Eyebrow>The road ahead</Eyebrow>
      <h2 id="journey-h" className="mt-1 font-serif text-2xl text-[#f6ead2]">
        Your Cognitia journey
      </h2>
      <ol className="relative mt-4 max-h-[300px] overflow-y-auto pr-2">
        <span className="absolute top-3 bottom-3 left-[15px] w-px bg-gradient-to-b from-[#e0b25c]/70 via-[#e0b25c]/30 to-[#e0b25c]/5" aria-hidden />
        {items.map((m, i) => {
          const body = (
            <>
              <span className={cn('relative z-10 grid size-8 shrink-0 place-items-center rounded-full border bg-[#120807]', m.ceremony ? 'border-[#e0b25c]/40 text-[#cbb994]' : 'border-[#e0b25c] text-[#f1d39a] shadow-[0_0_16px_-4px_rgba(224,178,92,.7)]')}>
                <m.icon className="size-4" strokeWidth={1.6} aria-hidden />
              </span>
              <span className="min-w-0 flex-1 border-b border-white/[.06] pb-2.5">
                <span className="flex items-baseline justify-between gap-3">
                  <span className={cn('truncate font-serif text-[1.05rem]', m.ceremony ? 'text-[#d9c9a8]' : 'text-[#f6ead2] group-hover:text-[#f6d79a]')}>{m.title}</span>
                  {m.badge && <span className="shrink-0 font-mono text-[0.7rem] tracking-wider text-[#e0b25c]">{m.badge}</span>}
                </span>
                <span className="block text-xs text-[#a8977a]">
                  {m.when}
                  {m.subtitle && ` · ${m.subtitle}`}
                </span>
              </span>
            </>
          )
          return (
            <motion.li key={m.key} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 + i * 0.06, duration: 0.35 }} className="mb-2.5 last:mb-0">
              {m.to ? (
                <Link to={m.to} className="group flex items-start gap-3">
                  {body}
                </Link>
              ) : (
                <div className="flex items-start gap-3">{body}</div>
              )}
            </motion.li>
          )
        })}
      </ol>
      {entries.length === 0 && (
        <p className="mt-3 pl-11 text-sm text-[#cbb994]">
          Your events will appear on this road.{' '}
          <Link to="/events" className="text-[#f1d39a] underline underline-offset-4">
            Pick your first battle
          </Link>
        </p>
      )}
    </section>
  )
}

function Teams({ entries }: { entries: MyEntry[] }) {
  const [joining, setJoining] = useState(false)
  const [code, setCode] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const qc = useQueryClient()
  const teams = entries.filter((e) => e.team)
  const join = useMutation({
    mutationFn: () => catalyst.teams.join(code.trim().toUpperCase()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['mine'] })
      setJoining(false)
      setCode('')
    },
    onError: (e) => {
      const m = e instanceof ApiError ? e.message : 'Could not join.'
      setErr(
        /register/i.test(m)
          ? 'Register for that event first (on its event page), then join with the code.'
          : /another team|already/i.test(m)
            ? 'You already have your own team for that event. Withdraw it under My Events, or join from the event page, then try again.'
            : m,
      )
    },
  })
  return (
    <section aria-labelledby="teams-h">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="teams-h" className="font-serif text-xl text-[#f6ead2]">
          Teams
        </h2>
        <span className="flex gap-4 font-display text-[0.62rem] tracking-[0.18em] uppercase">
          <Link to="/profile?tab=events" className="text-[#e0b25c] hover:text-[#f6d79a]">
            Manage
          </Link>
          <button
            onClick={() => {
              setErr(null)
              setJoining(true)
            }}
            className="inline-flex items-center gap-1 text-[#e0b25c] hover:text-[#f6d79a]"
          >
            <Link2 className="size-3.5" aria-hidden /> Join with code
          </button>
        </span>
      </div>
      {teams.length ? (
        <ul className="mt-2">
          {teams.slice(0, 3).map((e) => (
            <li key={e.event.event_id} className="flex items-baseline justify-between gap-3 border-b border-white/[.06] py-2 text-sm">
              <span className="truncate text-[#f3e4c4]">{isDefaultTeamName(e.team!.name) ? 'Unnamed team' : e.team!.name}</span>
              <span className="shrink-0 text-xs text-[#a8977a]">
                {e.team!.members_count}/{e.team!.max_team_size} · {e.event.name}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-[#a8977a]">No team yet. You create or join one while registering for a team event.</p>
      )}
      <Modal open={joining} onClose={() => setJoining(false)} title="Join a team">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            setErr(null)
            if (!/^[A-HJ-NP-Z2-9]{7}$/.test(code.trim().toUpperCase())) return setErr('Join codes are 7 letters and digits, like A7K9M2P.')
            join.mutate()
          }}
        >
          <label htmlFor="dash-code" className="label">
            Team code from your leader
          </label>
          <input id="dash-code" className="field font-mono text-lg tracking-[0.3em] uppercase" maxLength={7} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="A7K9M2P" autoComplete="off" />
          {err && (
            <p role="alert" className="mt-3 text-sm text-blood-300">
              {err}
            </p>
          )}
          <button type="submit" disabled={join.isPending} className="btn-ornate is-solid mt-5 w-full">
            {join.isPending && <Spinner />} Join team
          </button>
        </form>
      </Modal>
    </section>
  )
}

function Payments() {
  const { data } = useMyPayments()
  const rows = (data ?? []).slice(0, 3)
  return (
    <section aria-labelledby="pay-h">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="pay-h" className="font-serif text-xl text-[#f6ead2]">
          Payments
        </h2>
        <Link to="/profile?tab=payments" className="inline-flex items-center gap-1 font-display text-[0.62rem] tracking-[0.18em] text-[#e0b25c] uppercase hover:text-[#f6d79a]">
          Full ledger <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </div>
      {rows.length ? (
        <ul className="mt-2">
          {rows.map((t) => {
            const ok = t.order_status === 'verified'
            const bad = t.order_status === 'rejected'
            return (
              <li key={t.transaction_id} className="flex items-center justify-between gap-3 border-b border-white/[.06] py-2 text-sm">
                <span className="min-w-0">
                  <span className="block truncate font-mono text-[0.8rem] text-[#f3e4c4]">UTR {t.utr ?? '—'}</span>
                  <span className="text-xs text-[#a8977a]">
                    {fmtDate(t.timestamp, { day: 'numeric', month: 'short' })} · {ok ? 'Verified' : bad ? 'Rejected' : 'Being verified'}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-2 font-serif text-lg text-[#f6ead2]">
                  {rupees(t.amount)}
                  {ok ? <Check className="size-4 text-emerald-400" aria-hidden /> : bad ? <X className="size-4 text-blood-400" aria-hidden /> : <Hourglass className="size-4 text-amber-300" aria-hidden />}
                </span>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-[#a8977a]">No payments yet. Paid events ask for your UPI proof while you register.</p>
      )}
    </section>
  )
}

/** Overview: where you are on the path, then your journey beside your teams and payments. */
export function Dashboard() {
  const { user } = useAuth()
  const { data: entries, isLoading } = useMyEntries()
  const { data: pays } = useMyPayments()
  const list = entries ?? []
  return (
    <div className="space-y-5">
      <Panel glow className="px-5 py-4 sm:px-6">{isLoading ? <div className="skeleton h-32" /> : <ParticipantSteps steps={participantSteps(user!, list, pays ?? [])} />}</Panel>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Panel className="px-5 py-4 sm:px-6">{isLoading ? <div className="skeleton h-64" /> : <Journey entries={list} />}</Panel>
        <div className="flex flex-col gap-5">
          <Panel className="px-5 py-4 sm:px-6">
            <Teams entries={list} />
          </Panel>
          <Panel className="flex-1 px-5 py-4 sm:px-6">
            <Payments />
          </Panel>
        </div>
      </div>
    </div>
  )
}
