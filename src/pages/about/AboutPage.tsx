import { motion } from 'framer-motion'
import { ArrowRight, ArrowUpRight, CalendarDays, ChevronDown, Globe, MapPin, Phone, Shield, Swords, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { FEST } from '../../config/fest'
import { GENERAL_FAQS } from '../../data/content'
import { useEvents } from '../../hooks/queries'
import { houseOf } from '../../data/houses'
import { useDocumentMeta } from '../../hooks/useDocumentMeta'
import { CountUp } from '../../components/common/Motion'
import { ParticleLogo } from '../../components/about/ParticleLogo'
import { teamRange } from '../../services/account'
import type { FestEvent } from '../../data/events'
import { cn, fmtTime } from '../../utils/format'
import { useEffect, useState } from 'react'

const rise = { initial: { opacity: 0, y: 24 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '-60px' }, transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] as const } }

/** The same crimson card the event cards use, so About reads as part of the events site. */
const card = 'rounded-xl border border-blood-700/45 bg-gradient-to-b from-blood-900/70 via-ink-900/90 to-ink-950 shadow-[inset_0_1px_0_rgb(255_107_118/.12)]'
const pillSolid =
  'inline-flex h-10 items-center gap-2 rounded-full bg-gradient-to-b from-blood-500 to-blood-700 px-5 text-[0.7rem] font-bold tracking-[0.18em] text-parchment-50 uppercase shadow-[0_6px_18px_-8px_rgb(214_18_31/.8)] transition hover:from-blood-400 hover:to-blood-600'
const pillOutline =
  'inline-flex h-10 items-center gap-2 rounded-full border border-blood-500/45 px-5 text-[0.7rem] font-semibold tracking-[0.16em] text-parchment-100 uppercase transition hover:border-blood-300 hover:bg-blood-900/50 hover:text-parchment-50'

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="text-[0.68rem] font-semibold tracking-[0.32em] text-blood-300 uppercase">{children}</p>
}

function Heading({ children }: { children: React.ReactNode }) {
  return <h2 className="mt-3 font-display text-[clamp(1.5rem,2.4vw,2rem)] tracking-[0.05em] text-parchment-50 uppercase">{children}</h2>
}

/** From the Cognitia 2027 brochure: who to call, and where to register. */
const CONTACTS = [
  { name: 'Mr. Mandeep Singh', role: 'Assistant Professor & Dy. Dean, LPU', phone: '+91-98881-21794' },
  { name: 'Mr. Ruhul Choudhary', role: 'Senior Innovation Officer, LPU', phone: '+91-62846-26764' },
]
const ADDRESS = 'Jalandhar-Delhi G.T. Road, Phagwara, Punjab (India) 144411'
const REGISTRATION_SITE = 'cognitia.co.in'

/** Photos from the last edition, as in the brochure: public/images/about/edition-1..6.webp. */
const EDITION_PHOTOS = [
  ['/images/about/edition-1.webp', 'Guests in costume at the Cognitia opening'],
  ['/images/about/edition-2.webp', 'The throne on the main stage'],
  ['/images/about/edition-3.webp', 'The procession on the red carpet'],
  ['/images/about/edition-4.webp', 'The organising team at the Cognitia gate'],
  ['/images/about/edition-5.webp', 'A line-following robot on the Cognitia track'],
  ['/images/about/edition-6.webp', 'The dragon sculpture on campus'],
] as const

const ist = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', ...o }).format(new Date(iso))
const dayOf = (e: FestEvent) => (e.start_time ? e.start_time.slice(0, 10) : null)

/** About: the Cognitia logo in particles, then (after the brochure) the story, the houses of the realm, the three days, photos from the last edition, and registration, contacts and questions. */
export default function AboutPage() {
  useDocumentMeta('About', "About Cognitia 2027, LPU's inter-school techfest organised by DSRP: four houses, twenty events, 18 to 20 February.")
  const { data: events } = useEvents()
  const all = events ?? []
  // the houses, days and numbers all come from src/data/events.json
  const houses = [...new Set(all.map((e) => e.fest))].map((name) => ({ name, house: houseOf(name), events: all.filter((e) => e.fest === name) }))
  const byTime = (a: FestEvent, b: FestEvent) => (a.start_time ?? '').localeCompare(b.start_time ?? '')
  const days = [...new Set(all.flatMap((e) => dayOf(e) ?? []))].sort().map((d) => ({ d, events: all.filter((e) => dayOf(e) === d).sort(byTime) }))
  const first = days[0]?.d
  const last = days[days.length - 1]?.d
  const range = first && last ? `${ist(`${first}T12:00:00+05:30`, { day: 'numeric' })}–${ist(`${last}T12:00:00+05:30`, { day: 'numeric', month: 'long' })}` : '18–20 February'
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
            <h1 className="mt-4 font-display text-[clamp(2.1rem,4.4vw,3.6rem)] leading-[1.02] tracking-[0.05em] text-parchment-50 uppercase drop-shadow-[0_6px_30px_rgba(0,0,0,.9)]">
              The realm
              <br />
              <span className="bg-gradient-to-r from-gold-200 via-gold-400 to-gold-200 bg-clip-text text-transparent">of Cognitia</span>
            </h1>
            <p className="mt-5 max-w-md font-serif text-lg leading-relaxed text-parchment-200 italic [text-shadow:0_2px_12px_#000]">{FEST.description}</p>
            <p className="mt-6 hidden text-[0.62rem] tracking-[0.3em] text-parchment-500 uppercase lg:block">Touch the emblem</p>
          </motion.div>
        </div>
      </section>
      {/* the story (from the brochure) and the key numbers */}
      <section className="container-x relative pt-14 pb-16 sm:pt-20">
        <motion.div {...rise} className="grid items-center gap-10 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
          <div>
            <Eyebrow>Cognitia 2027 · LPU&apos;s inter-school techfest</Eyebrow>
            <h2 className="mt-3 font-display text-[clamp(1.8rem,3.2vw,2.8rem)] leading-tight tracking-[0.04em] text-parchment-50 uppercase">Innovation claims the throne</h2>
            <p className="mt-5 max-w-xl leading-relaxed text-parchment-200">
              The realm has gathered. Across the grounds of {FEST.institution}, {houses.length || 4} great houses raise their banners, and thousands of young minds ride in to answer one call. This is no war of swords or crowns. It is a war of ideas, where the sharpest mind is the strongest weapon and the boldest innovation is the only throne worth claiming.
            </p>
            <p className="mt-3 max-w-xl leading-relaxed text-parchment-400">
              Cognitia is LPU&apos;s flagship inter-school techfest, forged by the {FEST.organiserFull.replace(/,.*$/, '')}. Here, power is not inherited. It is earned through strategy, leadership and relentless innovation, from {range}.
            </p>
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
                <dt className="mt-1 text-[0.62rem] font-semibold tracking-[0.28em] text-blood-300 uppercase">{l}</dt>
              </div>
            ))}
            <a href={FEST.mapLink} target="_blank" rel="noreferrer" className={cn(card, 'group col-span-2 flex items-center justify-between gap-4 px-5 py-4 text-sm text-parchment-200 transition hover:border-blood-500/70 hover:text-parchment-50')}>
              <span className="flex items-center gap-3">
                <MapPin className="size-4 shrink-0 text-blood-400" aria-hidden /> {FEST.institution}, Phagwara, Punjab
              </span>
              <ArrowUpRight className="size-4 shrink-0 text-blood-300 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
            </a>
          </dl>
        </motion.div>
      </section>

      {/* houses of the realm: the four crests, what each house is about, and its events */}
      {houses.length > 0 && (
        <section className="container-x pb-16">
          <motion.div {...rise} className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Eyebrow>Houses of the realm</Eyebrow>
              <Heading>{houses.length} houses, one throne</Heading>
            </div>
            <p className="max-w-sm text-sm text-parchment-400">Every event belongs to one house. Tap an event to see its details, download the brochure and register.</p>
          </motion.div>
          <ul className="mt-6 grid gap-4 md:grid-cols-2">
            {houses.map(({ name, house, events: list }, i) => (
              <motion.li key={name} {...rise} transition={{ ...rise.transition, delay: i * 0.08 }} className={cn(card, 'group relative flex gap-5 overflow-hidden p-5 sm:gap-6 sm:p-6')}>
                <div className="pointer-events-none absolute -top-16 -left-16 size-64 rounded-full bg-blood-500/15 blur-3xl transition duration-700 group-hover:bg-blood-500/25" aria-hidden />
                {house && <img src={house.crest} alt={`House ${house.name} crest`} loading="lazy" decoding="async" className="relative h-32 w-auto shrink-0 self-start drop-shadow-[0_10px_24px_rgb(0_0_0/.7)] transition duration-700 group-hover:-translate-y-1 sm:h-40" />}
                <div className="relative min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[0.6rem] font-semibold tracking-[0.3em] text-blood-300 uppercase">House</p>
                      <h3 className="font-display text-2xl leading-none tracking-[0.06em] text-parchment-50 uppercase">{name}</h3>
                    </div>
                    <span className="shrink-0 rounded-full border border-blood-500/40 bg-ink-950/70 px-2.5 py-1 text-[0.6rem] font-semibold tracking-[0.18em] text-parchment-100 uppercase">{list.length} events</span>
                  </div>
                  {house && <p className="mt-3 text-sm leading-relaxed text-parchment-300 italic">{house.blurb}</p>}
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {list.map((e) => (
                      <li key={e.event_id}>
                        <Link
                          to={`/events?category=${encodeURIComponent(e.category)}&e=${e.event_id}`}
                          className="inline-flex rounded-full border border-blood-700/60 bg-ink-950/60 px-3 py-1.5 text-[0.76rem] text-parchment-200 transition hover:border-blood-400 hover:text-parchment-50"
                        >
                          {e.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <Link to={`/events?category=${encodeURIComponent(name)}`} className="mt-4 inline-flex items-center gap-1.5 text-[0.66rem] font-semibold tracking-[0.18em] text-blood-300 uppercase hover:text-parchment-50">
                    All {name} events <ArrowRight className="size-3.5" aria-hidden />
                  </Link>
                </div>
              </motion.li>
            ))}
          </ul>
        </section>
      )}

      {/* schedule of the events, day by day, as in the brochure */}
      {days.length > 0 && (
        <section className="container-x pb-16">
          <motion.div {...rise} className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Eyebrow>Schedule of the events</Eyebrow>
              <Heading>{range}</Heading>
            </div>
            <Link to="/schedule" className={pillOutline}>
              Full schedule <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </motion.div>
          <ol className="mt-6 grid gap-4 lg:grid-cols-3">
            {days.map(({ d, events: list }, i) => {
              const iso = `${d}T12:00:00+05:30`
              return (
                <motion.li key={d} {...rise} transition={{ ...rise.transition, delay: i * 0.08 }} className={cn(card, 'flex flex-col p-5')}>
                  <div className="flex items-center gap-4 border-b border-blood-700/40 pb-4">
                    <span className="grid w-14 shrink-0 place-items-center rounded-lg border border-blood-500/50 bg-ink-950/80 py-2 leading-none">
                      <span className="font-display text-2xl text-parchment-50">{ist(iso, { day: 'numeric' })}</span>
                      <span className="mt-1 text-[0.55rem] font-semibold tracking-[0.2em] text-blood-300 uppercase">{ist(iso, { month: 'short' })}</span>
                    </span>
                    <div>
                      <p className="font-display text-xl tracking-[0.06em] text-parchment-50 uppercase">Day {i + 1}</p>
                      <p className="text-[0.62rem] font-semibold tracking-[0.24em] text-parchment-400 uppercase">
                        {ist(iso, { weekday: 'long' })} · {list.length} events
                      </p>
                    </div>
                  </div>
                  <ul className="mt-3 divide-y divide-blood-700/25">
                    {list.map((e) => {
                      const h = houseOf(e.fest)
                      return (
                        <li key={e.event_id}>
                          <Link to={`/events?category=${encodeURIComponent(e.category)}&e=${e.event_id}`} className="flex items-center gap-3 py-2.5 text-sm text-parchment-200 transition hover:text-parchment-50">
                            {h ? <img src={h.crestSm} alt="" className="h-7 w-6 shrink-0 object-contain" /> : <span className="w-6" />}
                            <span className="min-w-0 flex-1 truncate">{e.name}</span>
                            <span className="shrink-0 text-xs text-parchment-500 tabular-nums">{e.start_time && !e.time_is_tentative ? fmtTime(e.start_time) : 'Time TBC'}</span>
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                </motion.li>
              )
            })}
          </ol>
        </section>
      )}

      {/* photos from the last edition, as in the brochure */}
      <section className="container-x pb-16">
        <motion.div {...rise}>
          <Eyebrow>From the last edition</Eyebrow>
          <Heading>The realm, in pictures</Heading>
        </motion.div>
        <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3">
          {EDITION_PHOTOS.map(([src, alt], i) => (
            <motion.li key={src} {...rise} transition={{ ...rise.transition, delay: (i % 3) * 0.08 }} className="group relative aspect-[3/2] overflow-hidden rounded-xl border border-blood-700/45 bg-blood-900">
              <img src={src} alt={alt} loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-blood-900/60 via-transparent to-transparent" aria-hidden />
            </motion.li>
          ))}
        </ul>
      </section>

      {/* registration, contacts, and questions */}
      <section id="faqs" className="container-x scroll-mt-28 pb-28">
        <motion.div {...rise} className={cn(card, 'grid gap-10 p-6 sm:p-10 lg:grid-cols-[1fr_1.6fr]')}>
          <div>
            <Eyebrow>Register &amp; contact</Eyebrow>
            <Heading>Before you register</Heading>
            <p className="mt-4 text-parchment-300">Organised by the {FEST.organiserFull}.</p>
            <p className="mt-2 flex gap-2.5 text-sm text-parchment-400">
              <MapPin className="mt-0.5 size-4 shrink-0 text-blood-400" aria-hidden /> {FEST.institution}, {ADDRESS}
            </p>
            <a href={`https://${REGISTRATION_SITE}/`} className="mt-2 flex items-center gap-2.5 text-sm text-parchment-200 hover:text-parchment-50">
              <Globe className="size-4 text-blood-400" aria-hidden /> {REGISTRATION_SITE}
            </a>
            <ul className="mt-6 space-y-3">
              {CONTACTS.map((c) => (
                <li key={c.phone} className="rounded-lg border border-blood-700/40 bg-ink-950/50 px-4 py-3">
                  <p className="font-display text-[1.02rem] tracking-[0.03em] text-parchment-50">{c.name}</p>
                  <p className="text-xs text-parchment-400">{c.role}</p>
                  <a href={`tel:${c.phone.replace(/-/g, '')}`} className="mt-1.5 inline-flex items-center gap-2 text-sm text-parchment-200 hover:text-parchment-50">
                    <Phone className="size-3.5 text-blood-400" aria-hidden /> {c.phone}
                  </a>
                </li>
              ))}
            </ul>
            <Link to="/contact" className={cn(pillOutline, 'mt-6')}>
              Contact the team
            </Link>
          </div>
          <div className="divide-y divide-blood-700/40 self-start border-y border-blood-700/40">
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
