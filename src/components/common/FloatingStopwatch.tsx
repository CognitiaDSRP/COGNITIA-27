import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { CalendarDays, MapPin, Radio, X } from 'lucide-react'
import { FEST } from '../../config/fest'
import { CEREMONIES } from '../../data/content'
import { useEvents } from '../../hooks/queries'
import { fmtDate, fmtTime } from '../../utils/format'

const START = new Date(FEST.startDate).getTime()
const END = new Date(FEST.endDate).getTime()
const REG = new Date(FEST.registrationDeadline).getTime()

const parts = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000))
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 }
}
const pad = (n: number) => String(n).padStart(2, '0')

/**
 * A detailed antique stopwatch that floats in the bottom-right corner of every page (except the landing film).
 * Its sweep hand and minute counter tick down to the fest; a gear turns behind a little window.
 * Tap it to open a card with everything time-related: the countdown, when registrations close,
 * the dates and venue, and during the fest what is live now and what is up next.
 *
 * The hands are moved by one requestAnimationFrame loop writing three transforms (paused when the
 * tab is hidden); the float is a CSS animation.
 */
export function FloatingStopwatch() {
  const [open, setOpen] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])

  // live hands
  const sec = useRef<SVGGElement>(null)
  const min = useRef<SVGGElement>(null)
  const gear = useRef<SVGGElement>(null)
  useEffect(() => {
    let raf = 0
    const tick = () => {
      const t = Date.now()
      const left = Math.max(0, START - t)
      // counting down: the sweep hand runs anticlockwise through the seconds left in this minute
      const s = left > 0 ? (left / 1000) % 60 : (t / 1000) % 60
      const m = left > 0 ? (left / 60000) % 30 : (t / 60000) % 30
      sec.current?.setAttribute('transform', `rotate(${s * 6} 60 80)`)
      min.current?.setAttribute('transform', `rotate(${m * 12} 60 98)`)
      gear.current?.setAttribute('transform', `rotate(${(t / 12) % 360} 78 64)`)
      raf = requestAnimationFrame(tick)
    }
    const vis = () => {
      cancelAnimationFrame(raf)
      if (!document.hidden) raf = requestAnimationFrame(tick)
    }
    vis()
    document.addEventListener('visibilitychange', vis)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', vis)
    }
  }, [])

  const before = now < START
  const during = now >= START && now < END
  const c = parts(before ? START - now : during ? END - now : 0)

  return (
    <div className="ph-lift fixed right-4 bottom-4 z-40 sm:right-6 sm:bottom-6">
      <AnimatePresence>{open && <Card now={now} onClose={() => setOpen(false)} />}</AnimatePresence>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={before ? `Cognitia starts in ${c.d} days ${c.h} hours. Open the countdown.` : 'Open the fest clock'}
        className="group flex flex-row-reverse items-end gap-2 focus-visible:outline-none"
      >
        <span className="relative block w-[60px] sm:w-[78px]">
          <span className="stopwatch-float block">
            <Watch sec={sec} min={min} gear={gear} />
          </span>
          <span className="stopwatch-shadow absolute -bottom-2 left-1/2 h-2 w-3/4 rounded-[50%] bg-black/60 blur-[3px]" aria-hidden />
        </span>
        <span className="mb-2 hidden rounded-full border border-gold-400/30 bg-ink-950/92 px-3 py-1.5 text-left transition group-hover:border-gold-300 sm:block">
          <span className="block text-[0.55rem] font-bold tracking-[0.24em] text-gold-400 uppercase">{before ? 'Cognitia in' : during ? 'Live · ends in' : 'Cognitia'}</span>
          <span className="block font-display text-sm text-parchment-50 tabular-nums">{before || during ? `${c.d}d ${pad(c.h)}h ${pad(c.m)}m ${pad(c.s)}s` : 'See you next year'}</span>
        </span>
      </button>
    </div>
  )
}

/** the watch itself, in SVG: bow, crown and pushers, knurled bezel, enamel face, sub-dial, gear window, glass */
function Watch({ sec, min, gear }: { sec: React.RefObject<SVGGElement | null>; min: React.RefObject<SVGGElement | null>; gear: React.RefObject<SVGGElement | null> }) {
  const ticks = useMemo(() => Array.from({ length: 60 }, (_, i) => i), [])
  return (
    <svg viewBox="0 0 120 140" className="block w-full drop-shadow-[0_10px_18px_rgba(0,0,0,.7)]" aria-hidden>
      <defs>
        <linearGradient id="sw-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fbe7b0" />
          <stop offset=".35" stopColor="#d9a64e" />
          <stop offset=".6" stopColor="#8a5a1c" />
          <stop offset="1" stopColor="#f0c878" />
        </linearGradient>
        <linearGradient id="sw-gold-v" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff1c8" />
          <stop offset=".5" stopColor="#c48f3c" />
          <stop offset="1" stopColor="#6b4210" />
        </linearGradient>
        <radialGradient id="sw-face" cx=".42" cy=".38" r=".75">
          <stop offset="0" stopColor="#2b1612" />
          <stop offset=".7" stopColor="#140a08" />
          <stop offset="1" stopColor="#070403" />
        </radialGradient>
        <radialGradient id="sw-glass" cx=".35" cy=".25" r=".7">
          <stop offset="0" stopColor="#fff" stopOpacity=".38" />
          <stop offset=".35" stopColor="#fff" stopOpacity=".06" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* bow and crown */}
      <circle cx="60" cy="14" r="10" fill="none" stroke="url(#sw-gold)" strokeWidth="4" />
      <rect x="53" y="22" width="14" height="9" rx="2" fill="url(#sw-gold-v)" />
      {[55, 58, 61, 64].map((x) => (
        <line key={x} x1={x} y1="23" x2={x} y2="30" stroke="#6b4210" strokeWidth=".8" />
      ))}
      <rect x="55.5" y="30" width="9" height="5" fill="url(#sw-gold-v)" />
      {/* side pushers */}
      <g transform="rotate(-42 60 80)">
        <rect x="55.5" y="22" width="9" height="9" rx="1.5" fill="url(#sw-gold-v)" />
      </g>
      <g transform="rotate(42 60 80)">
        <rect x="55.5" y="22" width="9" height="9" rx="1.5" fill="url(#sw-gold-v)" />
      </g>
      {/* case and knurled bezel */}
      <circle cx="60" cy="80" r="48" fill="url(#sw-gold)" />
      <circle cx="60" cy="80" r="44.5" fill="none" stroke="#5a370d" strokeWidth="3" strokeDasharray="1 1.6" opacity=".8" />
      <circle cx="60" cy="80" r="42" fill="url(#sw-gold-v)" />
      {/* enamel face */}
      <circle cx="60" cy="80" r="39" fill="url(#sw-face)" />
      {ticks.map((i) => {
        const a = (i * 6 * Math.PI) / 180
        const major = i % 5 === 0
        const r0 = major ? 31 : 34.5
        return <line key={i} x1={60 + Math.sin(a) * r0} y1={80 - Math.cos(a) * r0} x2={60 + Math.sin(a) * 37.5} y2={80 - Math.cos(a) * 37.5} stroke={major ? '#f3d08a' : '#b98a46'} strokeWidth={major ? 1.6 : 0.6} />
      })}
      {[60, 15, 30, 45].map((v, k) => {
        const a = (k * 90 * Math.PI) / 180
        return (
          <text key={v} x={60 + Math.sin(a) * 25} y={80 - Math.cos(a) * 25 + 2.6} fontSize="7.5" textAnchor="middle" fill="#f3d08a" style={{ fontFamily: 'var(--font-display)' }}>
            {v}
          </text>
        )
      })}
      {/* gear window (upper right) with a turning gear */}
      <circle cx="78" cy="64" r="7.5" fill="#0a0504" stroke="#c48f3c" strokeWidth=".8" />
      <g ref={gear}>
        <circle cx="78" cy="64" r="4.6" fill="none" stroke="#e0b25c" strokeWidth="1.6" strokeDasharray="1.4 1.2" />
        <circle cx="78" cy="64" r="2.4" fill="#8a5a1c" />
        <line x1="74" y1="64" x2="82" y2="64" stroke="#e0b25c" strokeWidth=".8" />
        <line x1="78" y1="60" x2="78" y2="68" stroke="#e0b25c" strokeWidth=".8" />
      </g>
      {/* minute counter sub-dial */}
      <circle cx="60" cy="98" r="9" fill="#0e0706" stroke="#c48f3c" strokeWidth=".7" />
      {Array.from({ length: 30 }, (_, i) => {
        const a = (i * 12 * Math.PI) / 180
        return <line key={i} x1={60 + Math.sin(a) * 7} y1={98 - Math.cos(a) * 7} x2={60 + Math.sin(a) * 8.4} y2={98 - Math.cos(a) * 8.4} stroke="#b98a46" strokeWidth=".4" />
      })}
      <g ref={min}>
        <line x1="60" y1="98" x2="60" y2="91" stroke="#d6121f" strokeWidth="1.1" strokeLinecap="round" />
      </g>
      <circle cx="60" cy="98" r="1.2" fill="#e0b25c" />
      <text x="60" y="62" fontSize="4.6" textAnchor="middle" fill="#cdbfa6" letterSpacing=".6" style={{ fontFamily: 'var(--font-display)' }}>
        COGNITIA
      </text>
      {/* sweep seconds hand */}
      <g ref={sec}>
        <line x1="60" y1="88" x2="60" y2="44" stroke="#d6121f" strokeWidth="1.2" strokeLinecap="round" />
        <circle cx="60" cy="92" r="2.6" fill="none" stroke="#d6121f" strokeWidth="1" />
      </g>
      <circle cx="60" cy="80" r="2.8" fill="url(#sw-gold-v)" />
      {/* glass */}
      <circle cx="60" cy="80" r="39" fill="url(#sw-glass)" />
      <path d="M30 66 A34 34 0 0 1 58 44" stroke="#fff" strokeOpacity=".35" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  )
}

interface Slot {
  id: string
  start: string
  end: string | null
  title: string
  venue: string
  to?: string
}

/** the open card: every time-related fact we have */
function Card({ now, onClose }: { now: number; onClose: () => void }) {
  const { data } = useEvents()
  const slots = useMemo<Slot[]>(
    () =>
      [
        ...(data ?? []).filter((e) => e.start_time && e.status !== 'cancelled').map((e) => ({ id: `e${e.event_id}`, start: e.start_time!, end: e.end_time, title: e.name, venue: e.venue, to: `/events?e=${e.event_id}` })),
        ...CEREMONIES,
      ].sort((a, b) => a.start.localeCompare(b.start)),
    [data],
  )
  const live = slots.filter((s) => {
    const a = new Date(s.start).getTime()
    const b = s.end ? new Date(s.end).getTime() : a + 3600_000
    return now >= a && now < b
  })
  const next = slots.find((s) => new Date(s.start).getTime() > now)
  const before = now < START
  const during = now >= START && now < END
  const c = parts(before ? START - now : during ? END - now : 0)
  const reg = parts(REG - now)
  const day = during ? Math.floor((now - START) / 86400_000) + 1 : 0
  // share of the wait that has passed since registrations opened (a gentle progress ring for the card)
  const n = parts(next ? new Date(next.start).getTime() - now : 0)

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  }, [onClose])

  return (
    <motion.div
      role="dialog"
      aria-label="Fest clock"
      initial={{ opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 12, scale: 0.97 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="absolute right-0 bottom-full mb-3 w-[min(92vw,360px)] origin-bottom-right overflow-hidden rounded-2xl border border-gold-400/25 bg-ink-950/97 shadow-[0_30px_80px_-20px_rgba(0,0,0,.9)]"
    >
      <div className="relative px-5 pt-5 pb-4">
        <button onClick={onClose} className="absolute top-3 right-3 grid size-8 place-items-center rounded-full text-parchment-400 hover:bg-white/5 hover:text-parchment-50" aria-label="Close">
          <X className="size-4" />
        </button>
        <p className="text-[0.6rem] font-bold tracking-[0.3em] text-gold-400 uppercase">{before ? 'The gates open in' : during ? `Day ${day} of 3 · ends in` : 'Cognitia 2027'}</p>
        {before || during ? (
          <div className="mt-3 grid grid-cols-4 gap-2 text-center">
            {(
              [
                [c.d, 'Days'],
                [c.h, 'Hours'],
                [c.m, 'Mins'],
                [c.s, 'Secs'],
              ] as const
            ).map(([v, l]) => (
              <div key={l} className="rounded-xl border border-gold-400/15 bg-ink-900/70 py-2.5">
                <p className="font-display text-2xl text-parchment-50 tabular-nums">{l === 'Days' ? v : pad(v)}</p>
                <p className="text-[0.52rem] font-bold tracking-[0.22em] text-gold-400/80 uppercase">{l}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 font-display text-xl text-parchment-50">The realm has closed its gates. See you next year.</p>
        )}
      </div>

      <dl className="space-y-3 border-t border-gold-400/10 px-5 py-4 text-sm">
        <div className="flex items-start gap-3">
          <CalendarDays className="mt-0.5 size-4 shrink-0 text-gold-400" aria-hidden />
          <div>
            <dt className="sr-only">Dates</dt>
            <dd className="text-parchment-100">
              {fmtDate(FEST.startDate, { day: 'numeric', month: 'short' })} – {fmtDate(FEST.endDate, { day: 'numeric', month: 'short', year: 'numeric' })}
            </dd>
            <dd className="text-xs text-parchment-400">
              Gates open {fmtTime(FEST.startDate)} on day one · IST
            </dd>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <MapPin className="mt-0.5 size-4 shrink-0 text-gold-400" aria-hidden />
          <div>
            <dt className="sr-only">Venue</dt>
            <dd className="text-parchment-100">{FEST.venue}</dd>
          </div>
        </div>
        {REG > now && (
          <div className="rounded-xl border border-amber-400/20 bg-amber-400/5 px-3 py-2.5">
            <dt className="text-[0.58rem] font-bold tracking-[0.24em] text-amber-300 uppercase">Registrations close in</dt>
            <dd className="mt-0.5 font-display text-parchment-50 tabular-nums">
              {reg.d}d {pad(reg.h)}h {pad(reg.m)}m · {fmtDate(FEST.registrationDeadline, { day: 'numeric', month: 'short' })}, {fmtTime(FEST.registrationDeadline)}
            </dd>
          </div>
        )}
      </dl>

      {(live.length > 0 || next) && (
        <div className="space-y-3 border-t border-gold-400/10 px-5 py-4">
          {live.length > 0 && (
            <div>
              <p className="flex items-center gap-1.5 text-[0.58rem] font-bold tracking-[0.24em] text-[#ff7a6d] uppercase">
                <Radio className="size-3 animate-pulse" aria-hidden /> Live now
              </p>
              <ul className="mt-1.5 space-y-1">
                {live.slice(0, 3).map((s) => (
                  <li key={s.id} className="truncate text-sm text-parchment-100">
                    {s.to ? (
                      <Link to={s.to} onClick={onClose} className="hover:text-gold-200">
                        {s.title}
                      </Link>
                    ) : (
                      s.title
                    )}{' '}
                    <span className="text-parchment-500">· {s.venue}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {next && (
            <div>
              <p className="text-[0.58rem] font-bold tracking-[0.24em] text-gold-400 uppercase">Up next · in {n.d > 0 ? `${n.d}d ${n.h}h` : `${n.h}h ${pad(n.m)}m`}</p>
              <p className="mt-1 text-sm text-parchment-100">
                {next.to ? (
                  <Link to={next.to} onClick={onClose} className="hover:text-gold-200">
                    {next.title}
                  </Link>
                ) : (
                  next.title
                )}
              </p>
              <p className="text-xs text-parchment-400">
                {fmtDate(next.start, { weekday: 'short', day: 'numeric', month: 'short' })}, {fmtTime(next.start)} · {next.venue}
              </p>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 border-t border-gold-400/10 p-3">
        <Link to="/schedule" onClick={onClose} className="rounded-full border border-gold-400/30 py-2 text-center text-[0.66rem] font-bold tracking-[0.2em] text-parchment-100 uppercase hover:border-gold-300">
          Full schedule
        </Link>
        <Link to="/events" onClick={onClose} className="rounded-full bg-gold-400 py-2 text-center text-[0.66rem] font-bold tracking-[0.2em] text-[#2a1606] uppercase hover:bg-gold-300">
          Register
        </Link>
      </div>
    </motion.div>
  )
}
