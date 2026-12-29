import { motion } from 'framer-motion'
import { ArrowRight, ArrowUpRight, CalendarDays, ChevronDown, Mail, MapPin, Shield, Swords, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { FEST } from '../../config/fest'
import { GENERAL_FAQS } from '../../data/content'
import { useEvents } from '../../hooks/queries'
import { HouseGallery } from '../../components/about/HouseGallery'
import { useDocumentMeta } from '../../hooks/useDocumentMeta'
import { CountUp } from '../../components/common/Motion'
import { ParticleLogo } from '../../components/about/ParticleLogo'
import { PatronsSection } from '../../components/about/PatronsSection'
import { teamRange } from '../../services/account'
import type { FestEvent } from '../../data/events'
import { cn } from '../../utils/format'
import { useEffect, useState } from 'react'

const rise = { initial: { opacity: 0, y: 8 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '-60px' }, transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] as const } }

const card = 'panel'
const pillSolid = 'btn-ornate is-solid'
const pillOutline = 'btn-ornate'

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="text-sm font-medium text-parchment-300">{children}</p>
}

const ist = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', ...o }).format(new Date(iso))
const dayOf = (e: FestEvent) => (e.start_time ? e.start_time.slice(0, 10) : null)

/** About: the Cognitia logo in particles as the opening, then the story with the key numbers, the three days, the four houses with their events, and questions. */
export default function AboutPage() {
  useDocumentMeta('About', 'Meet the patrons and organizing committee of Cognitia, the inter-school techfest of Lovely Professional University.')
  const { data: events } = useEvents()
  const all = events ?? []
  // the houses, days and numbers all come from src/data/events.json
  const houses = [...new Set(all.map((e) => e.fest))].map((name) => ({ name, events: all.filter((e) => e.fest === name) }))
  const days = [...new Set(all.flatMap((e) => dayOf(e) ?? []))].sort().map((d) => ({ d, events: all.filter((e) => dayOf(e) === d) }))
  const first = all.find((e) => e.start_time)
  const last = [...all].reverse().find((e) => e.start_time)
  const range = first?.start_time && last?.start_time ? `${ist(first.start_time, { day: 'numeric' })}–${ist(last.start_time, { day: 'numeric', month: 'long' })}` : 'February'
  const team = all[0] ? teamRange(all[0]) : ''
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.innerWidth >= 1024)
  useEffect(() => {
    const on = () => setWide(window.innerWidth >= 1024)
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])

  return (
    <>
      {/* opening: the Cognitia logo in glowing particles that scatter at a touch, title beside it */}
      <section className={cn('relative isolate flex h-[100svh] min-h-[620px] overflow-hidden bg-[#070404] [mask-image:linear-gradient(180deg,#000_78%,transparent)]', wide ? 'items-center' : 'items-end')}>
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_40%_60%_at_68%_0%,rgba(255,214,160,.10),transparent_70%),radial-gradient(ellipse_30%_40%_at_8%_95%,rgba(255,120,40,.12),transparent_70%),radial-gradient(ellipse_30%_40%_at_96%_90%,rgba(255,120,40,.10),transparent_70%)]" aria-hidden />
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[repeating-linear-gradient(100deg,transparent_0_120px,rgba(255,220,170,.025)_120px_180px)] [mask-image:linear-gradient(180deg,#000,transparent_75%)]" aria-hidden />
        <ParticleLogo focusX={wide ? 0.7 : 0.5} className="absolute inset-0 h-full w-full cursor-crosshair touch-pan-y" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[22%] bg-gradient-to-t from-[#0b0606] via-[#0b0606]/70 to-transparent" aria-hidden />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_45%,transparent_55%,rgba(0,0,0,.7)_100%)]" aria-hidden />
        <div className={cn('pointer-events-none container-x relative', wide ? '' : 'pb-[7svh] text-center')}>
          <motion.div {...rise} className={cn(wide && 'max-w-xl')}>
            <Eyebrow>Est. MMXXVII · Lovely Professional University</Eyebrow>
            <h1 className="mt-4 page-title drop-shadow-[0_6px_30px_rgba(0,0,0,.9)]">
              The realm
              <br />
              <span className="text-parchment-100">of Cognitia</span>
            </h1>
            <p className="mt-5 max-w-md font-serif text-lg leading-relaxed text-parchment-200 italic [text-shadow:0_2px_12px_#000]">{FEST.description}</p>
            <p className="mt-6 hidden text-[0.62rem] tracking-[0.3em] text-parchment-500 uppercase lg:block">Touch the emblem</p>
          </motion.div>
        </div>
      </section>
      {/* the story and the key numbers */}
      <section className="container-x relative pt-14 pb-16 sm:pt-20">
        <motion.div {...rise} className="grid items-center gap-10 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
          <div>
            <Eyebrow>About Cognitia</Eyebrow>
            <h2 className="mt-3 font-display text-[clamp(1.7rem,3vw,2.6rem)] leading-tight tracking-[0.04em] text-parchment-50 uppercase">
              {houses.length || 4} houses. {all.length || 20} events. {days.length || 3} days.
            </h2>
            <p className="mt-5 max-w-xl leading-relaxed text-parchment-200">
              Cognitia is the inter-school techfest of {FEST.institution}, organised by {FEST.organiser}. From {range}, the campus splits into {houses.length || 4} houses, each with its own set of events: Aerion in the air, Aurelia on stage, Cognis on code and ideas, and Mechatron in the robot arena.
            </p>
            <p className="mt-3 max-w-xl leading-relaxed text-parchment-400">Sign in with Google, register for an event, and share your team code so your teammates can join. Team names and members can be changed until the event day.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/events" className={pillSolid}>
                Explore events <ArrowRight className="size-3.5" aria-hidden />
              </Link>
              <Link to="/schedule" className={pillOutline}>
                See the schedule
              </Link>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-3">
            {(
              [
                [all.length, 'Events', Swords, ''],
                [houses.length, 'Houses', Shield, ''],
                [days.length, 'Days', CalendarDays, ''],
                [0, 'Team size', Users, team],
              ] as const
            ).map(([n, l, Icon, text]) => (
              <div key={l} className={cn(card, 'relative overflow-hidden p-5')}>
                <Icon className="absolute -right-2 -bottom-2 size-16 text-blood-500/10" aria-hidden />
                <dd className="font-display text-4xl text-parchment-50">{text || <CountUp to={n} />}</dd>
                <dt className="mt-1 text-sm text-parchment-300">{l}</dt>
              </div>
            ))}
            <a href={FEST.mapLink} target="_blank" rel="noreferrer" className={cn(card, 'group col-span-2 flex items-center justify-between gap-4 px-5 py-4 text-sm text-parchment-200 transition hover:border-blood-500/70 hover:text-parchment-50')}>
              <span className="flex items-center gap-3">
                <MapPin className="size-4 text-blood-400" aria-hidden /> {FEST.venue}
              </span>
              <ArrowUpRight className="size-4 text-blood-300 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
            </a>
          </dl>
        </motion.div>
      </section>

      {/* the three days */}
      {days.length > 0 && (
        <section className="container-x pb-16">
          <motion.div {...rise}>
            <Eyebrow>When</Eyebrow>
            <h2 className="mt-3 font-display text-[clamp(1.5rem,2.4vw,2rem)] tracking-[0.05em] text-parchment-50 uppercase">{range}</h2>
          </motion.div>
          <ol className="mt-6 grid gap-3 sm:grid-cols-3">
            {days.map(({ d, events: list }, i) => {
              const iso = `${d}T12:00:00+05:30`
              return (
                <motion.li key={d} {...rise} transition={{ ...rise.transition, delay: i * 0.08 }} className={cn(card, 'flex items-center gap-4 p-5')}>
                  <span className="grid w-14 shrink-0 place-items-center rounded-lg border border-blood-500/50 bg-ink-950/80 py-2 leading-none">
                    <span className="font-display text-2xl text-parchment-50">{ist(iso, { day: 'numeric' })}</span>
                    <span className="mt-1 text-[0.55rem] font-semibold tracking-[0.2em] text-blood-300 uppercase">{ist(iso, { month: 'short' })}</span>
                  </span>
                  <div className="min-w-0">
                    <p className="text-[0.62rem] font-semibold tracking-[0.28em] text-parchment-400 uppercase">
                      Day {i + 1} · {ist(iso, { weekday: 'long' })}
                    </p>
                    <p className="mt-1 text-parchment-100">
                      {list.length} events · {[...new Set(list.map((e) => e.fest))].join(', ')}
                    </p>
                  </div>
                </motion.li>
              )
            })}
          </ol>
        </section>
      )}

      <HouseGallery houses={houses} />

      <PatronsSection />

      {/* questions, and who to ask */}
      <section id="faqs" className="container-x scroll-mt-28 pb-28">
        <motion.div {...rise} className={cn(card, 'grid gap-10 p-6 sm:p-10 lg:grid-cols-[1fr_1.6fr]')}>
          <div>
            <Eyebrow>Questions</Eyebrow>
            <h2 className="mt-3 font-display text-[clamp(1.5rem,2.4vw,2rem)] tracking-[0.05em] text-parchment-50 uppercase">Before you register</h2>
            <p className="mt-4 text-parchment-300">
              Organised by {FEST.organiser}, {FEST.organiserFull.replace(/^Department/, 'the Department')}.
            </p>
            <a href={`mailto:${FEST.contact.email}`} className="mt-5 flex items-center gap-3 text-parchment-100 hover:text-parchment-50">
              <Mail className="size-4 text-blood-400" aria-hidden /> {FEST.contact.email}
            </a>
            <Link to="/contact" className={cn(pillOutline, 'mt-7')}>
              Contact the team
            </Link>
          </div>
          <div className="divide-y divide-blood-700/40 border-y border-blood-700/40">
            {GENERAL_FAQS.map((f) => (
              <details key={f.q} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 font-display text-[1.05rem] tracking-[0.03em] text-parchment-50 transition hover:text-parchment-100">
                  {f.q}
                  <span className="grid size-8 shrink-0 place-items-center rounded-full border border-blood-500/45 text-blood-300 transition group-open:rotate-180 group-open:border-blood-300">
                    <ChevronDown className="size-4" aria-hidden />
                  </span>
                </summary>
                <p className="pr-14 pb-5 leading-relaxed text-parchment-300">{f.a}</p>
              </details>
            ))}
          </div>
        </motion.div>
      </section>
    </>
  )
}
