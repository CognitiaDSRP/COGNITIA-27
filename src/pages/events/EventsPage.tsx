import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CalendarX2, Code2, Cpu, Search, SearchX, SlidersHorizontal, Sparkles, X, type LucideIcon } from 'lucide-react'
import { categoryMeta } from '../../config/categories'
import { houseOf } from '../../data/houses'
import { useEvents } from '../../hooks/queries'
import { useDocumentMeta } from '../../hooks/useDocumentMeta'
import { fee, isTeamEvent, registrationWindow, WINDOW_META } from '../../services/account'
import type { FestEvent } from '../../data/events'
import { cn, fmtDate } from '../../utils/format'
import { EmptyState, ErrorState } from '../../components/common/UI'
import { EventCard, EventCardSkeleton } from '../../components/events/EventCard'
import { EventPopup } from '../../components/events/EventPopup'
import { PhoneHero } from '../../components/common/Phone'

const dayKey = (iso: string | null) => (iso ? new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(iso)) : 'tba')

/** Filter keys kept in the URL, so a filtered list can be shared. `e` is the open event popup. */
const FILTERS = ['q', 'category', 'track', 'day', 'format', 'price', 'open'] as const
type FilterKey = Exclude<(typeof FILTERS)[number], 'q'>

/** Icons for the event tracks in events.json (Hardware, Software, General). */
const TRACK_ICON: Record<string, LucideIcon> = { hardware: Cpu, software: Code2 }
const trackIcon = (t: string) => TRACK_ICON[t.toLowerCase()] ?? Sparkles

export default function EventsPage() {
  useDocumentMeta('Events', 'Every Cognitia event across Aerion, Aurelia, Cognis and Mechatron. Search, filter by fest, track and day, download the brochure and register.')
  const { data, isLoading, isError, refetch } = useEvents()
  const [params, setParams] = useSearchParams()
  const [showFilters, setShowFilters] = useState(false)
  const [toRegister, setToRegister] = useState(false)

  const q = params.get('q') ?? ''
  const cat = params.get('category') ?? 'all'
  const track = params.get('track') ?? 'all'
  const day = params.get('day') ?? 'all'
  const format = params.get('format') ?? 'all'
  const price = params.get('price') ?? 'all'
  const open = params.get('open') === '1'
  const activeCount = [cat, track, day, format, price].filter((v) => v !== 'all').length + (open ? 1 : 0)

  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params)
    if (v === 'all' || v === '') next.delete(k)
    else next.set(k, v)
    setParams(next, { replace: true })
  }
  const clear = () => {
    const next = new URLSearchParams(params)
    FILTERS.forEach((k) => next.delete(k))
    setParams(next, { replace: true })
  }

  // the options come from the events themselves, so the filters always fit the current line-up
  const categories = useMemo(() => [...new Set(data?.map((e) => e.category) ?? [])].sort(), [data])
  const tracks = useMemo(() => [...new Set(data?.map((e) => e.track).filter(Boolean) ?? [])].sort(), [data])
  const days = useMemo(() => [...new Set(data?.map((e) => dayKey(e.start_time)) ?? [])].sort(), [data])
  // a filter is shown only when it can split the events (today every event is a 1-5 team at the same fee)
  const splits = useMemo(() => {
    const all = data ?? []
    const has = (f: (e: FestEvent) => boolean) => all.some(f) && !all.every(f)
    return {
      format: has(isTeamEvent),
      price: has((e) => fee(e) === 0),
      open: has((e) => WINDOW_META[registrationWindow(e)].canRegister),
    }
  }, [data])

  /** Does the event pass every filter, leaving out `skip` (used for the counts beside each option)? */
  const matches = (e: FestEvent, skip?: FilterKey) => {
    const needle = q.trim().toLowerCase()
    return (
      (!needle || e.name.toLowerCase().includes(needle) || (e.short_description ?? '').toLowerCase().includes(needle) || (e.description ?? '').toLowerCase().includes(needle) || e.track.toLowerCase().includes(needle) || e.venue.toLowerCase().includes(needle)) &&
      (skip === 'category' || cat === 'all' || e.category === cat) &&
      (skip === 'track' || track === 'all' || e.track === track) &&
      (skip === 'day' || day === 'all' || dayKey(e.start_time) === day) &&
      (skip === 'format' || format === 'all' || (format === 'team') === isTeamEvent(e)) &&
      (skip === 'price' || price === 'all' || (price === 'free') === (fee(e) === 0)) &&
      (skip === 'open' || !open || WINDOW_META[registrationWindow(e)].canRegister)
    )
  }
  const count = (skip: FilterKey, f: (e: FestEvent) => boolean) => (data ?? []).filter((e) => f(e) && matches(e, skip)).length

  const filtered = (data ?? []).filter((e) => matches(e)).sort((a, b) => (a.start_time ?? '9').localeCompare(b.start_time ?? '9') || a.name.localeCompare(b.name))

  // the popup is in the URL (?e=ID) so an event can be linked to directly
  const openId = Number(params.get('e'))
  const current = data?.find((e) => e.event_id === openId) ?? null
  const openEvent = (e: FestEvent, register = false) => {
    setToRegister(register)
    const next = new URLSearchParams(params)
    next.set('e', String(e.event_id))
    setParams(next)
  }
  const closeEvent = () => {
    const next = new URLSearchParams(params)
    next.delete('e')
    setParams(next, { replace: true })
  }

  const chip = (active: boolean) =>
    cn(
      'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[0.7rem] font-semibold tracking-[0.12em] uppercase transition',
      active ? 'border-gold-400 bg-gold-400 text-[#2a1606]' : 'border-blood-700/40 text-parchment-300 hover:border-blood-500/50 hover:text-parchment-50',
    )

  return (
    <>
      <PhoneHero eyebrow="Build · Break · Reimagine" title="Events" />
      <header className="relative hidden pt-[5.5rem] pb-5 sm:pt-24 md:block">
        <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-full bg-[radial-gradient(ellipse_60%_90%_at_20%_0%,rgba(224,178,92,.07),transparent_70%)]" aria-hidden />
        <div className="container-x flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div>
            <p className="mb-2 text-[0.7rem] font-semibold tracking-[0.32em] text-gold-400 uppercase">Build · Break · Reimagine</p>
            <h1 className="font-display text-[clamp(2.2rem,5vw,4rem)] leading-none tracking-[0.06em] text-parchment-50 uppercase">Events</h1>
          </div>
          {data && data.length > 0 && (
            <dl className="flex gap-7 sm:gap-10">
              {(
                [
                  [data.length, 'Events'],
                  [days.filter((d) => d !== 'tba').length, 'Days'],
                  [data.filter((e) => WINDOW_META[registrationWindow(e)].canRegister).length, 'Open now'],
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

      <div className="container-x grid gap-8 pb-16 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-10">
        {/* filters: a sticky column on the left on desktop, a toggled panel on phones */}
        <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <label className="relative block">
            <span className="sr-only">Search events</span>
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-parchment-400" aria-hidden />
            <input
              type="search"
              value={q}
              onChange={(e) => set('q', e.target.value)}
              placeholder="Search events or venues"
              className="h-11 w-full rounded-full border border-blood-700/40 bg-ink-900/80 pr-4 pl-10 text-sm text-parchment-50 placeholder:text-parchment-500 focus:border-gold-400/60 focus:outline-none"
            />
          </label>
          {/* phones: the fests as a row of chips under the search, like the reference */}
          {categories.length > 1 && (
            <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:hidden" role="group" aria-label="Fest">
              {[['all', 'All Events'] as [string, string], ...categories.map((c) => [c, categoryMeta(c).label] as [string, string])].map(([v, l]) => (
                <button key={v} type="button" onClick={() => set('category', v)} aria-pressed={cat === v} className={cn(chip(cat === v), 'h-9')}>
                  {l}
                </button>
              ))}
            </div>
          )}
          <button type="button" onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters} className={cn(chip(activeCount > 0), 'mt-3 h-10 lg:hidden')}>
            <SlidersHorizontal className="size-3.5" aria-hidden /> Filters{activeCount ? ` · ${activeCount}` : ''}
          </button>
          <div className={cn('mt-4 space-y-6 rounded-2xl border border-blood-700/35 bg-ink-900/50 p-5', showFilters ? 'block' : 'hidden lg:block')}>
            {categories.length > 1 && (
              <fieldset>
                <legend className="mb-2.5 text-[0.62rem] font-semibold tracking-[0.24em] text-gold-400 uppercase">Fest</legend>
                <div className="flex flex-col gap-1">
                  {[['all', 'All events'] as [string, string], ...categories.map((c) => [c, categoryMeta(c).label] as [string, string])].map(([v, l]) => {
                    const Icon = v === 'all' ? null : categoryMeta(v).icon
                    const crest = v === 'all' ? null : houseOf(v)?.crestSm
                    const n = count('category', (e) => v === 'all' || e.category === v)
                    return (
                      <button
                        key={v}
                        type="button"
                        onClick={() => set('category', v)}
                        aria-pressed={cat === v}
                        className={cn('flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition', cat === v ? 'bg-gold-400 font-semibold text-[#2a1606]' : 'text-parchment-200 hover:bg-blood-900/50')}
                      >
                        {crest ? <img src={crest} alt="" className="-my-1.5 h-8 w-7 object-contain drop-shadow-[0_2px_6px_rgb(0_0_0/.6)]" /> : Icon ? <Icon className="size-4" aria-hidden /> : <span className="size-4" />}
                        <span className="flex-1">{l}</span>
                        <span className={cn('text-xs tabular-nums', cat === v ? 'text-[#2a1606]/70' : 'text-parchment-500')}>{n}</span>
                      </button>
                    )
                  })}
                </div>
              </fieldset>
            )}
            {tracks.length > 1 && (
              <fieldset>
                <legend className="mb-2.5 text-[0.62rem] font-semibold tracking-[0.24em] text-gold-400 uppercase">Track</legend>
                <div className="flex flex-wrap gap-2">
                  {[['all', 'All'] as [string, string], ...tracks.map((t) => [t, t] as [string, string])].map(([v, l]) => {
                    const Icon = v === 'all' ? null : trackIcon(v)
                    return (
                      <button key={v} type="button" onClick={() => set('track', v)} aria-pressed={track === v} className={chip(track === v)}>
                        {Icon && <Icon className="size-3.5" aria-hidden />}
                        {l}
                        <span className="tabular-nums opacity-60">{count('track', (e) => v === 'all' || e.track === v)}</span>
                      </button>
                    )
                  })}
                </div>
              </fieldset>
            )}
            {days.length > 1 && (
              <fieldset>
                <legend className="mb-2.5 text-[0.62rem] font-semibold tracking-[0.24em] text-gold-400 uppercase">Day</legend>
                <div className="flex flex-wrap gap-2">
                  {[['all', 'All'] as [string, string], ...days.map((d) => [d, d === 'tba' ? 'TBA' : fmtDate(`${d}T12:00:00+05:30`, { day: 'numeric', month: 'short' })] as [string, string])].map(([v, l]) => (
                    <button key={v} type="button" onClick={() => set('day', v)} aria-pressed={day === v} className={chip(day === v)}>
                      {l}
                      <span className="tabular-nums opacity-60">{count('day', (e) => v === 'all' || dayKey(e.start_time) === v)}</span>
                    </button>
                  ))}
                </div>
              </fieldset>
            )}
            {(
              [
                ['Format', 'format', format, [['all', 'All'], ['solo', 'Solo'], ['team', 'Team']]],
                ['Entry fee', 'price', price, [['all', 'All'], ['free', 'Free'], ['paid', 'Paid']]],
              ] as const
            )
              .filter(([, k, value]) => splits[k] || value !== 'all')
              .map(([label, k, value, opts]) => (
              <fieldset key={k}>
                <legend className="mb-2.5 text-[0.62rem] font-semibold tracking-[0.24em] text-gold-400 uppercase">{label}</legend>
                <div className="flex flex-wrap gap-2">
                  {opts.map(([v, l]) => (
                    <button key={v} type="button" onClick={() => set(k, v)} aria-pressed={value === v} className={chip(value === v)}>
                      {l}
                    </button>
                  ))}
                </div>
              </fieldset>
            ))}
            {(splits.open || open) && (
            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-parchment-200">
              <input type="checkbox" checked={open} onChange={(e) => set('open', e.target.checked ? '1' : '')} className="size-4 accent-[#d6121f]" />
              Registrations open
            </label>
            )}
            {activeCount > 0 && (
              <button type="button" onClick={clear} className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.16em] text-parchment-400 uppercase hover:text-parchment-50">
                <X className="size-3.5" aria-hidden /> Clear filters
              </button>
            )}
          </div>
        </aside>

        <div className="min-w-0">
        {(() => {
          const house = cat === 'all' ? null : houseOf(cat)
          if (!house) return null
          return (
            <motion.div key={house.name} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="relative mb-5 flex items-center gap-5 overflow-hidden rounded-xl border border-blood-700/45 bg-gradient-to-r from-blood-900/80 via-ink-900/90 to-ink-950 p-4 pr-6 shadow-[inset_0_1px_0_rgb(255_107_118/.12)] sm:gap-7 sm:p-5">
              <div className="pointer-events-none absolute -left-10 top-1/2 size-56 -translate-y-1/2 rounded-full bg-blood-500/20 blur-3xl" aria-hidden />
              <img src={house.crest} alt={`House ${house.name} crest`} className="relative h-24 w-auto shrink-0 drop-shadow-[0_8px_20px_rgb(0_0_0/.7)] sm:h-32" />
              <div className="relative min-w-0">
                <p className="text-[0.62rem] font-semibold tracking-[0.3em] text-blood-300 uppercase">House</p>
                <h2 className="font-display text-[clamp(1.5rem,3vw,2.2rem)] leading-none tracking-[0.06em] text-parchment-50 uppercase">{house.name}</h2>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-parchment-300 italic">{house.blurb}</p>
              </div>
            </motion.div>
          )
        })()}
        <p className="mb-4 text-sm text-parchment-400" aria-live="polite">
          {isLoading ? 'Loading events…' : data?.length ? `${filtered.length} of ${data.length} events` : ''}
        </p>
        {isError ? (
          <ErrorState onRetry={() => refetch()} />
        ) : isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 8 }, (_, i) => (
              <EventCardSkeleton key={i} />
            ))}
          </div>
        ) : data && data.length === 0 ? (
          <EmptyState icon={CalendarX2} title="Events are being announced" body="The first events will appear here as soon as they are published." />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No events match"
            body="Try a different search or clear the filters."
            action={
              <button onClick={clear} className="btn-ornate">
                Clear filters
              </button>
            }
          />
        ) : (
          // a fixed grid: every card keeps the same width, even when a day or filter shows only one
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((e, i) => (
              <motion.div
                key={e.event_id}
                className="min-w-0"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i, 8) * 0.04, duration: 0.4 }}
              >
                <EventCard event={e} onOpen={openEvent} />
              </motion.div>
            ))}
          </div>
        )}
        </div>
      </div>

      <EventPopup event={current} toRegister={toRegister} onClose={closeEvent} />
    </>
  )
}
