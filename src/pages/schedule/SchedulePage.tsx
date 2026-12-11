import { useEffect, useMemo, useState } from 'react'
import { LiquidReveal } from '../../components/ui/LiquidReveal'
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

/** Portrait pair for the liquid reveal, both facing right (background cut out; the small set on phones). */
const SMALL = typeof window !== 'undefined' && window.innerWidth < 768
const POSTER = {
  front: SMALL ? '/images/schedule/portrait-dany-sm.webp' : '/images/schedule/portrait-dany.webp',
  back: SMALL ? '/images/schedule/portrait-jon-sm.webp' : '/images/schedule/portrait-jon.webp',
  alt: 'Two portraits; move over or touch to reveal the second',
}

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
      <PhoneHero eyebrow="Indian Standard Time" title="Schedule" />
      <header className="relative hidden pt-28 pb-6 sm:pt-32 md:block">
        <div className="container-x flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div>
            <p className="mb-2 text-[0.7rem] font-semibold tracking-[0.32em] text-gold-400 uppercase">Indian Standard Time</p>
            <h1 className="page-title">Schedule</h1>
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
                  <dt className="text-sm text-parchment-300">{l}</dt>
                  <dd className="font-display text-3xl text-parchment-50 sm:text-4xl">{n}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </header>


      <div className="container-x pb-16 lg:grid lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] lg:gap-10 xl:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        {/* the two portraits: a column on the left on desktop (it stays in view), above the schedule on phones.
            Move over (or touch) one to wash in the other */}
        <aside aria-label="Portraits" className="mb-8 flex flex-col items-center lg:sticky lg:top-24 lg:mb-0 lg:self-start">
          <div className="aspect-[2/3] w-[min(100%,17rem)] lg:w-[min(100%,calc((100dvh-8rem)*0.6667))]">
            <LiquidReveal front={POSTER.front} back={POSTER.back} alt={POSTER.alt} />
          </div>
          <p className="mt-1 text-center text-xs text-parchment-500">Move over the portrait, or touch it</p>
        </aside>

        <div className="min-w-0">
        {/* days: one bar across the top, stuck under the navigation while the day scrolls */}
        <div className="sticky top-[3.75rem] z-20 -mx-4 mb-6 bg-gradient-to-b from-ink-950 via-ink-950/95 to-ink-950/0 px-4 pt-2 pb-4 sm:-mx-6 sm:px-6 md:top-[4.5rem] lg:mx-0 lg:px-0">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#66343a] bg-[#231619] p-2 shadow-[0_8px_28px_-16px_#000,inset_0_1px_0_rgb(255_163_169/.06)]">
            <div role="tablist" aria-label="Fest day" className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {days.map((d, i) => (
                <button
                  key={d}
                  role="tab"
                  aria-selected={d === day}
                  onClick={() => pick(d)}
                  className={cn(
                    'flex min-h-11 shrink-0 items-center gap-2.5 rounded-xl border px-3.5 py-2 text-left text-sm transition',
                    d === day ? 'border-blood-400 bg-blood-700 font-semibold text-parchment-50 shadow-[inset_0_1px_0_#ffffff26]' : 'border-transparent text-parchment-200 hover:border-[#8e3942] hover:bg-[#48151c]/60',
                  )}
                >
                  <span className={cn('font-deco text-base leading-none', d === day ? 'text-gold-200' : 'text-gold-300')}>{ROMAN[i] ?? i + 1}</span>
                  <span>
                    {fmtDate(`${d}T12:00:00+05:30`, { weekday: 'short', day: 'numeric', month: 'short' })}
                    {d === today && <span className="ml-1.5 text-[0.65rem] tracking-[0.15em] uppercase">· today</span>}
                  </span>
                  <span className={cn('rounded-full px-1.5 text-xs tabular-nums', d === day ? 'bg-black/25 text-parchment-100' : 'text-parchment-500')}>{count(d)}</span>
                </button>
              ))}
            </div>
            {(live.length > 0 || next) && (
              <div className="hidden min-w-0 items-center gap-3 border-l border-[#a33744]/40 pr-3 pl-4 text-sm md:flex">
                {live.length > 0 ? (
                  <>
                    <span className="flex shrink-0 items-center gap-1.5 text-[0.62rem] font-bold tracking-[0.16em] text-[#ff8a7a] uppercase">
                      <span className="size-2 animate-pulse rounded-full bg-[#ff4a3d]" /> Live now
                    </span>
                    <span className="truncate text-parchment-50">{live[0].title}</span>
                  </>
                ) : (
                  next && (
                    <>
                      <span className="shrink-0 text-[0.62rem] font-bold tracking-[0.16em] text-[#ffa3a9] uppercase">First up</span>
                      <span className="max-w-[22rem] truncate text-parchment-50">{next.title}</span>
                      <span className="shrink-0 text-xs text-parchment-400">
                        {fmtDate(next.start, { day: 'numeric', month: 'short' })} · {fmtTime(next.start)}
                      </span>
                    </>
                  )
                )}
              </div>
            )}
          </div>
        </div>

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
                        className={cn('relative z-10 mt-1 hidden size-3 shrink-0 rounded-full border-2 sm:block', st === 'live' ? 'border-[#ff4a3d] bg-[#ff4a3d]' : 'border-gold-300 bg-ink-950')}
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
                        <p className="mt-1.5 break-words font-display text-[1.15rem] leading-snug tracking-[0.03em] text-parchment-50 transition group-hover:text-gold-100">{s.title}</p>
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
                            'group flex items-start gap-4 rounded-xl border px-4 py-4 transition-colors sm:px-5',
                            st === 'live' ? 'border-blood-400/60 bg-blood-900/40' : 'border-parchment-400/20 bg-ink-900/60 hover:border-blood-400/60',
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
      </div>
    </>
  )
}
