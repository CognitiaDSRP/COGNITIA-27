import { motion } from 'framer-motion'
import { ArrowRight, ArrowUpRight, CalendarDays, ChevronDown, Mail, MapPin, Shield, Swords, Trophy } from 'lucide-react'
import { Link } from 'react-router-dom'
import { FEST } from '../../config/fest'
import { GENERAL_FAQS } from '../../data/content'
import { useEvents } from '../../hooks/queries'
import { HOUSES } from '../../data/realm'
import { useDocumentMeta } from '../../hooks/useDocumentMeta'
import { CountUp } from '../../components/common/Motion'
import { ParticleLogo } from '../../components/about/ParticleLogo'
import { cn } from '../../utils/format'
import { useEffect, useState } from 'react'

const rise = { initial: { opacity: 0, y: 24 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '-60px' }, transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] as const } }

/** The site's carved panel: wine-dark, a gold hairline along the top, gold corners. */
function Carved({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('relative h-full overflow-hidden rounded-2xl border border-gold-400/20 bg-[linear-gradient(160deg,rgba(64,14,18,.5),rgba(14,8,8,.94)_58%)] shadow-[0_30px_70px_-45px_rgba(0,0,0,.95)]', className)}>
      <span className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-gold-300/70 to-transparent" aria-hidden />
      {['top-2 left-2 border-t border-l', 'top-2 right-2 border-t border-r', 'bottom-2 left-2 border-b border-l', 'bottom-2 right-2 border-b border-r'].map((c) => (
        <span key={c} className={cn('pointer-events-none absolute size-3 border-gold-400/50', c)} aria-hidden />
      ))}
      {children}
    </div>
  )
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-3 text-[0.68rem] font-semibold tracking-[0.36em] text-gold-400 uppercase">
      <span className="h-px w-10 bg-gradient-to-r from-transparent to-gold-400" aria-hidden />
      {children}
    </p>
  )
}

/** About: the Cognitia logo in particles as the opening, then the story and numbers, three pillars on film stills, the seven houses, and questions. */
export default function AboutPage() {
  useDocumentMeta('About', 'About Cognitia, the inter-school techfest of Lovely Professional University organised by DSRP.')
  const { data: events } = useEvents()
  const categories = new Set(events?.map((e) => e.category) ?? []).size
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.innerWidth >= 1024)
  useEffect(() => {
    const on = () => setWide(window.innerWidth >= 1024)
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])

  return (
    <>
      {/* opening: the Cognitia logo in glowing particles that scatter at a touch, title beside it */}
      <section className={cn('relative isolate flex h-[100svh] min-h-[620px] overflow-hidden bg-[#070404]', wide ? 'items-center' : 'items-end')}>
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

      {/* the story, with the numbers beside it, in a carved panel */}
      <section className="container-x relative -mt-6 pb-20">
        <motion.div {...rise}>
          <Carved className="grid gap-10 p-7 sm:p-10 lg:grid-cols-[1.3fr_1fr] lg:gap-14">
            <div>
              <Eyebrow>The story</Eyebrow>
              <p className="mt-5 font-serif text-[clamp(1.15rem,1.7vw,1.45rem)] leading-relaxed text-parchment-50">
                <span className="float-left mt-1 mr-2.5 font-display text-[3.2em] leading-[0.8] text-gold-300">C</span>ognitia turns the LPU campus into a living realm. For three days, students from every school build, break and reimagine: hackathons, robowars, AI challenges, design duels, quizzes, gaming and startup pitches.
              </p>
              <p className="mt-5 max-w-xl leading-relaxed text-parchment-300">Every event takes its registrations here. Sign in with Google, add your battles to the cart, pay once, and bring your team.</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link to="/events" className="btn-ornate is-solid !px-5 !py-2.5 text-[0.7rem]">
                  Explore events <ArrowRight className="size-3.5" aria-hidden />
                </Link>
                <Link to="/schedule" className="btn-ornate !px-5 !py-2.5 text-[0.7rem]">
                  See the schedule
                </Link>
              </div>
            </div>
            <div className="self-center">
              <dl className="grid grid-cols-2 gap-3">
                {(
                  [
                    [events?.length ?? 0, 'Events', Swords],
                    [3, 'Days', CalendarDays],
                    [categories, 'Arenas', Trophy],
                    [HOUSES.length, 'Houses', Shield],
                  ] as const
                ).map(([n, l, Icon]) => (
                  <div key={l} className="relative overflow-hidden rounded-xl border border-gold-400/20 bg-ink-950/60 p-4">
                    <Icon className="absolute -right-2 -bottom-2 size-16 text-gold-400/10" aria-hidden />
                    <dd className="font-display text-4xl text-parchment-50">
                      <CountUp to={n} />
                    </dd>
                    <dt className="mt-1 text-[0.62rem] font-semibold tracking-[0.3em] text-gold-400 uppercase">{l}</dt>
                  </div>
                ))}
              </dl>
              <a href={FEST.mapLink} target="_blank" rel="noreferrer" className="group mt-3 flex items-center justify-between gap-4 rounded-xl border border-gold-400/20 bg-ink-950/60 px-4 py-3.5 text-sm text-parchment-200 transition hover:border-gold-300/60 hover:text-parchment-50">
                <span className="flex items-center gap-3">
                  <MapPin className="size-4 text-gold-400" aria-hidden /> {FEST.venue}
                </span>
                <ArrowUpRight className="size-4 text-gold-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
              </a>
            </div>
          </Carved>
        </motion.div>
      </section>

      {/* three pillars, each on a still from the film */}
      <section className="container-x pb-20">
        <motion.div {...rise}>
          <Eyebrow>What we stand for</Eyebrow>
        </motion.div>
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {(
            [
              ['I', 'Build', 'Ship something real in a weekend. Hackathons, IoT forges and project expos where ideas leave the whiteboard.', '/film/sd/150.webp'],
              ['II', 'Break', 'Test it against the best. Robowars, AI challenges and design duels where only the strongest work survives.', '/film/sd/312.webp'],
              ['III', 'Reimagine', 'See it differently. Talks from people who build for a living, a cultural night, and a house crowned on the last.', '/film/sd/402.webp'],
            ] as const
          ).map(([n, t, b, img], i) => (
            <motion.li key={t} {...rise} transition={{ ...rise.transition, delay: i * 0.1 }} className="group">
              <Carved className="flex h-full flex-col">
                <div className="relative h-40 overflow-hidden">
                  <img src={img} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover opacity-75 transition duration-[1.2s] group-hover:scale-105 group-hover:opacity-95" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#140909] via-[#140909]/30 to-transparent" aria-hidden />
                  <span className="absolute bottom-3 left-6 font-display text-5xl text-transparent [-webkit-text-stroke:1px_rgb(240_200_120/.85)]">{n}</span>
                </div>
                <div className="px-6 pt-2 pb-7">
                  <h3 className="font-display text-xl tracking-[0.08em] text-parchment-50 uppercase">{t}</h3>
                  <p className="mt-2 leading-relaxed text-parchment-300">{b}</p>
                </div>
              </Carved>
            </motion.li>
          ))}
        </ol>
      </section>

      {/* the seven houses, as banners */}
      <section className="container-x pb-20">
        <motion.div {...rise} className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Eyebrow>Seven banners</Eyebrow>
            <h2 className="mt-3 font-display text-[clamp(1.6rem,2.6vw,2.2rem)] tracking-[0.05em] text-parchment-50 uppercase">The houses</h2>
          </div>
          <p className="max-w-sm text-sm text-parchment-400">Every participant rides for a house. Wins earn points, and the strongest house is crowned on the final night.</p>
        </motion.div>
        <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {HOUSES.map((h, i) => (
            <motion.li key={h.id} {...rise} transition={{ ...rise.transition, delay: i * 0.05 }}>
              <div
                className="group relative flex h-full flex-col items-center overflow-hidden rounded-b-[2.2rem] border border-t-0 px-3 pt-6 pb-8 text-center transition duration-500 hover:-translate-y-1"
                style={{ borderColor: `${h.colors[0]}66`, background: `linear-gradient(180deg, ${h.colors[1]}cc, #0c0707 92%)` }}
              >
                <span className="absolute inset-x-0 top-0 h-1" style={{ background: h.colors[0] }} aria-hidden />
                <span className="grid size-12 place-items-center rounded-full border font-display text-lg" style={{ borderColor: h.colors[0], color: h.colors[0] }} aria-hidden>
                  {h.name[0]}
                </span>
                <h3 className="mt-3 font-display text-[0.95rem] tracking-[0.06em] text-parchment-50 uppercase">{h.name}</h3>
                <p className="mt-1 text-[0.62rem] tracking-[0.14em] text-parchment-400 uppercase">{h.domain}</p>
                <p className="mt-3 font-serif text-sm text-parchment-200 italic">“{h.motto}”</p>
              </div>
            </motion.li>
          ))}
        </ul>
      </section>

      {/* questions, and who to ask */}
      <section id="faqs" className="container-x scroll-mt-28 pb-28">
        <motion.div {...rise}>
          <Carved className="grid gap-10 p-7 sm:p-10 lg:grid-cols-[1fr_1.6fr]">
            <div>
              <Eyebrow>Questions</Eyebrow>
              <h2 className="mt-3 font-display text-[clamp(1.6rem,2.6vw,2.2rem)] tracking-[0.05em] text-parchment-50 uppercase">Before you ride in</h2>
              <p className="mt-4 text-parchment-300">
                Organised by {FEST.organiser}, {FEST.organiserFull.replace(/^Department/, 'the Department')}.
              </p>
              <a href={`mailto:${FEST.contact.email}`} className="mt-5 flex items-center gap-3 text-gold-200 hover:text-gold-100">
                <Mail className="size-4" aria-hidden /> {FEST.contact.email}
              </a>
              <Link to="/contact" className="btn-ornate mt-7 !px-5 !py-2.5 text-[0.7rem]">
                Contact the team
              </Link>
            </div>
            <div className="divide-y divide-gold-400/15 border-y border-gold-400/15">
              {GENERAL_FAQS.map((f) => (
                <details key={f.q} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 font-display text-[1.05rem] tracking-[0.03em] text-parchment-50 transition hover:text-gold-100">
                    {f.q}
                    <span className="grid size-8 shrink-0 place-items-center rounded-full border border-gold-400/30 text-gold-300 transition group-open:rotate-180 group-open:border-gold-300">
                      <ChevronDown className="size-4" aria-hidden />
                    </span>
                  </summary>
                  <p className="pr-14 pb-5 leading-relaxed text-parchment-300">{f.a}</p>
                </details>
              ))}
            </div>
          </Carved>
        </motion.div>
      </section>
    </>
  )
}
