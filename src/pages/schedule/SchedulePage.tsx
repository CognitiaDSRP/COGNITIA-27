import { useEffect, useMemo, useState } from 'react'
import { PhoneHero } from '../../components/common/Phone'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, ArrowUpRight, CalendarX, Clock, MapPin, Sparkles } from 'lucide-react'
import { categoryMeta } from '../../config/categories'
import { CEREMONIES } from '../../data/content'
import { useEvents } from '../../hooks/queries'
import { useDocumentMeta } from '../../hooks/useDocumentMeta'
import { cn, fmtDate, fmtTime } from '../../utils/format'
import { EmptyState, ErrorState } from '../../components/common/UI'

interface Slot {
  id: string
  start: string
  end: string | null
  title: string
  venue: string
  kind: string
  eventId?: number
}

const IST_DAY = (iso: string | number | Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(iso))
const ROMAN = ['I', 'II', 'III', 'IV', 'V']
const tone = (kind: string) => (/ceremony/i.test(kind) ? '#ff5a4a' : /talk|cultural/i.test(kind) ? '#f3e3c3' : '#e0b25c')
/** "9:00 am" → ["9:00", "AM"] */
const splitTime = (iso: string) => {
  const t = fmtTime(iso)
  const m = t.match(/^(.*?)\s*([ap]\.?m\.?)$/i)
  return m ? [m[1], m[2].replace(/\./g, '').toUpperCase()] : [t, '']
}
const minutes = (s: Slot) => (s.end ? Math.round((new Date(s.end).getTime() - new Date(s.start).getTime()) / 60000) : 0)
const duration = (mins: number) => (mins <= 0 ? '' : mins < 60 ? `${mins} min` : `${Math.floor(mins / 60)} h${mins % 60 ? ` ${mins % 60} min` : ''}`)

/**
 * Schedule, at the Events page's scale: the same header and stats, the days in a sticky side
 * panel (with what is live now or first up), and the day's events as compact rows on a thin
 * gold line, each opening its event.
 */
export default function SchedulePage() {
  useDocumentMeta('Schedule', 'Day-by-day timetable for Cognitia: every event, ceremony and talk with times and venues.')
  const { data, isLoading, isError, refetch } = useEvents()
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(t)
  }, [])

  const slots = useMemo<Slot[]>(() => {
    const evs: Slot[] = (data ?? [])
      .filter((e) => e.start_time && e.status !== 'cancelled')
      .map((e) => ({ id: `e${e.event_id}`, start: e.start_time!, end: e.end_time, title: e.name, venue: e.venue, kind: e.category, eventId: e.event_id }))
    return [...evs, ...CEREMONIES].sort((a, b) => a.start.localeCompare(b.start))
  }, [data])
  const days = useMemo(() => [...new Set(slots.map((s) => IST_DAY(s.start)))].sort(), [slots])
  const today = IST_DAY(now)
  const [picked, setPicked] = useState<string | null>(null)
  const day = picked && days.includes(picked) ? picked : days.includes(today) ? today : days[0]
  const items = useMemo(() => slots.filter((s) => IST_DAY(s.start) === day), [slots, day])
  const dayIndex = days.indexOf(day)

  const status = (s: Slot) => {
    const st = new Date(s.start).getTime()
    const en = s.end ? new Date(s.end).getTime() : st + 3600_000
    return now >= st && now < en ? 'live' : now < st ? 'upcoming' : 'done'
  }
  const live = slots.filter((s) => status(s) === 'live')
  const next = slots.find((s) => status(s) === 'upcoming')
  const nextToday = items.find((s) => status(s) === 'upcoming')?.id

  const pick = (d: string) => setPicked(d)
  const count = (d: string) => slots.filter((s) => IST_DAY(s.start) === d).length
  const ceremonies = items.filter((s) => !s.eventId).length

  return (
    <>
      {/* ── header: the same scale as the Events page ─────────────────── */}
      <PhoneHero eyebrow="Three days in the realm · IST" title="Schedule" />
      <header className="relative hidden pt-[5.5rem] pb-5 sm:pt-24 md:block">
        <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-full bg-[radial-gradient(ellipse_60%_90%_at_20%_0%,rgba(224,178,92,.07),transparent_70%)]" aria-hidden />
        <div className="container-x flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div>
            <p className="mb-2 text-[0.7rem] font-semibold tracking-[0.32em] text-gold-400 uppercase">Three days in the realm · IST</p>
            <h1 className="font-display text-[clamp(2.2rem,5vw,4rem)] leading-none tracking-[0.06em] text-parchment-50 uppercase">Schedule</h1>
          </div>
          {slots.length > 0 && (
            <dl className="flex gap-7 sm:gap-10">
              {(
                [
                  [slots.filter((s) => s.eventId).length, 'Events'],
                  [days.length, 'Days'],
                  [slots.filter((s) => !s.eventId).length, 'Ceremonies & talks'],
                ] as const
              ).map(([n, l]) => (
                <div key={l} className="flex flex-col-reverse">
                  <dt className="text-[0.6rem] font-semibold tracking-[0.24em] text-gold-400 uppercase">{l}</dt>
                  <dd className="font-display text-3xl text-parchment-50 sm:text-4xl">{n}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </header>

      <div className="container-x grid grid-cols-[minmax(0,1fr)] gap-8 pb-16 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-10">
        {/* days: a sticky column on desktop, a row of chips on phones */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-blood-700/35 bg-ink-900/50 p-5">
            <p className="mb-2.5 text-[0.62rem] font-semibold tracking-[0.24em] text-gold-400 uppercase">Day</p>
            <div role="tablist" aria-label="Fest day" className="-mx-1 flex gap-1 overflow-x-auto px-1 lg:flex-col">
              {days.map((d, i) => (
                <button
                  key={d}
                  role="tab"
                  aria-selected={d === day}
                  onClick={() => pick(d)}
                  className={cn('flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition', d === day ? 'bg-gold-400 font-semibold text-[#2a1606]' : 'text-parchment-200 hover:bg-blood-900/50')}
                >
                  <span className={cn('font-display lg:w-9 text-xs tracking-[0.15em]', d === day ? 'text-[#2a1606]/80' : 'text-gold-400')}>{ROMAN[i] ?? i + 1}</span>
                  <span className="flex-1">
                    {fmtDate(`${d}T12:00:00+05:30`, { weekday: 'short', day: 'numeric', month: 'short' })}
                    {d === today && <span className="ml-1.5 text-[0.65rem] tracking-[0.15em] uppercase">· today</span>}
                  </span>
                  <span className={cn('text-xs tabular-nums', d === day ? 'text-[#2a1606]/70' : 'text-parchment-500')}>{count(d)}</span>
                </button>
              ))}
            </div>
            {(live.length > 0 || next) && (
              <div className="mt-5 hidden border-t border-blood-700/35 pt-4 text-sm lg:block">
                {live.length > 0 ? (
                  <>
                    <p className="flex items-center gap-2 text-[0.62rem] font-semibold tracking-[0.24em] text-[#ff8a7a] uppercase">
                      <span className="size-2 animate-pulse rounded-full bg-[#ff4a3d]" /> Live now
                    </p>
                    <p className="mt-1 text-parchment-50">{live[0].title}</p>
                  </>
                ) : (
                  next && (
                    <>
                      <p className="text-[0.62rem] font-semibold tracking-[0.24em] text-gold-400 uppercase">First up</p>
                      <p className="mt-1 text-parchment-50">{next.title}</p>
                      <p className="text-xs text-parchment-400">
                        {fmtDate(next.start, { day: 'numeric', month: 'short' })} · {fmtTime(next.start)}
                      </p>
                    </>
                  )
                )}
              </div>
            )}
          </div>
          <p className="mt-3 hidden px-1 text-xs leading-relaxed text-parchment-500 lg:block">All times are Indian Standard Time. Open an event for its rules and registration.</p>
        </aside>

        <div className="min-w-0">
          {isError ? (
            <ErrorState onRetry={() => refetch()} />
          ) : isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }, (_, i) => (
                <div key={i} className="skeleton h-20 rounded-2xl" />
              ))}
            </div>
          ) : !days.length ? (
            <EmptyState icon={CalendarX} title="The schedule is being drawn up" body="Timings appear here as soon as events are published." />
          ) : (
            <>
              <div className="mb-4 flex items-baseline justify-between gap-4">
                <h2 className="font-display text-xl tracking-[0.04em] text-parchment-50">
                  <span className="mr-2 text-sm tracking-[0.2em] text-gold-400">DAY {ROMAN[dayIndex] ?? dayIndex + 1}</span>
                  {fmtDate(`${day}T12:00:00+05:30`, { weekday: 'long', day: 'numeric', month: 'long' })}
                </h2>
                <p className="hidden text-sm text-parchment-400 sm:block">
                  {items.length - ceremonies} event{items.length - ceremonies === 1 ? '' : 's'}
                  {ceremonies ? ` · ${ceremonies} ceremon${ceremonies === 1 ? 'y' : 'ies'} & talks` : ''}
                </p>
              </div>

              <ol className="relative space-y-3">
                <span className="absolute top-4 bottom-4 left-[110px] hidden w-px bg-gradient-to-b from-gold-400/50 via-gold-400/20 to-transparent sm:block" aria-hidden />
                {items.map((s, i) => {
                  const st = status(s)
                  const [hhmm, ampm] = splitTime(s.start)
                  const mins = minutes(s)
                  const overnight = !!s.end && IST_DAY(s.end) !== IST_DAY(s.start)
                  const Icon = s.eventId ? categoryMeta(s.kind).icon : Sparkles
                  const row = (
                    <>
                      <div className="w-[52px] shrink-0 text-right sm:w-[68px]">
                        <p className="font-display text-lg leading-none text-gold-200 tabular-nums">{hhmm}</p>
                        <p className="mt-1 text-[0.58rem] font-semibold tracking-[0.25em] text-gold-400">{ampm}</p>
                      </div>
                      <span
                        className={cn('relative z-10 mt-1 hidden size-3 shrink-0 rounded-full border-2 sm:block', st === 'live' ? 'border-[#ff4a3d] bg-[#ff4a3d] shadow-[0_0_12px_#ff4a3d]' : 'border-gold-300 bg-ink-950 shadow-[0_0_10px_rgb(224_178_92/.5)]')}
                        aria-hidden
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[0.6rem] font-semibold tracking-[0.18em] uppercase" style={{ color: tone(s.kind), borderColor: `${tone(s.kind)}55` }}>
                            <Icon className="size-3" aria-hidden /> {s.eventId ? categoryMeta(s.kind).label : s.kind}
                          </span>
                          {st === 'live' && <span className="animate-pulse rounded-full bg-[#ff4a3d]/15 px-2.5 py-0.5 text-[0.6rem] font-semibold tracking-[0.18em] text-[#ff8a7a] uppercase">● Live now</span>}
                          {s.id === nextToday && st !== 'live' && <span className="rounded-full bg-gold-400/15 px-2.5 py-0.5 text-[0.6rem] font-semibold tracking-[0.18em] text-gold-200 uppercase">Up next</span>}
                        </div>
                        <p className="mt-1.5 truncate font-display text-[1.15rem] leading-snug tracking-[0.03em] text-parchment-50 transition group-hover:text-gold-100">{s.title}</p>
                        <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-xs text-parchment-400">
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="size-3.5 text-gold-400/80" aria-hidden /> {s.venue}
                          </span>
                          {(mins > 0 || overnight) && (
                            <span className="inline-flex items-center gap-1.5">
                              <Clock className="size-3.5 text-gold-400/80" aria-hidden /> {overnight ? `until ${fmtTime(s.end!)} next day` : `${duration(mins)} · until ${fmtTime(s.end!)}`}
                            </span>
                          )}
                        </div>
                      </div>
                      {s.eventId && (
                        <span className="hidden shrink-0 items-center gap-1.5 self-center text-[0.68rem] font-semibold tracking-[0.18em] text-parchment-300 uppercase transition group-hover:text-gold-200 sm:inline-flex">
                          Details <ArrowUpRight className="size-3.5" aria-hidden />
                        </span>
                      )}
                    </>
                  )
                  return (
                    <motion.li
                      key={s.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.04, duration: 0.35 }}
                      className={cn(st === 'done' && 'opacity-55')}
                    >
                      {s.eventId ? (
                        <Link
                          to={`/events?e=${s.eventId}`}
                          className={cn(
                            'group flex items-start gap-4 rounded-2xl border bg-gradient-to-br px-4 py-3.5 transition duration-300 hover:-translate-y-0.5 sm:px-5',
                            st === 'live' ? 'border-[#ff4a3d]/50 from-[#2a0c0a] to-ink-950' : 'border-blood-700/40 from-ink-900/90 to-ink-950 hover:border-blood-500/70 hover:shadow-[0_10px_30px_-15px_rgb(224_178_92/.45)]',
                          )}
                        >
                          {row}
                        </Link>
                      ) : (
                        <div className="flex items-start gap-4 rounded-2xl border border-dashed border-blood-700/45 bg-ink-950/60 px-4 py-3.5 sm:px-5">{row}</div>
                      )}
                    </motion.li>
                  )
                })}
              </ol>
              {dayIndex < days.length - 1 && (
                <button type="button" onClick={() => pick(days[dayIndex + 1])} className="mt-5 inline-flex items-center gap-2 rounded-full border border-blood-500/40 px-4 py-2 text-[0.68rem] font-semibold tracking-[0.18em] text-parchment-100 uppercase hover:border-blood-500/70">
                  On to day {ROMAN[dayIndex + 1]} <ArrowRight className="size-3.5" aria-hidden />
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </>
  )
}
