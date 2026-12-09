import { motion } from 'framer-motion'
import { Mail } from 'lucide-react'
import { FEST } from '../../config/fest'
import { IMG } from '../../config/images'
import { TIER_LABELS } from '../../data/content'
import { useSponsors } from '../../hooks/queries'
import { useDocumentMeta } from '../../hooks/useDocumentMeta'
import type { Sponsor, SponsorTier } from '../../types'
import { cn } from '../../utils/format'

const ORDER: SponsorTier[] = ['title', 'powered-by', 'platinum', 'gold', 'silver', 'media', 'associate']

/**
 * Sponsors: one picture (IMG.sponsors.backdrop) with the sponsors' logos laid over it, title
 * sponsor largest, then each tier smaller. For now the logos are placeholders; give a sponsor a
 * `logo` and it replaces the placeholder mark. Below the picture, the sponsorship email.
 */
export default function SponsorsPage() {
  useDocumentMeta('Sponsors', 'The partners and sponsors who make Cognitia possible.')
  const { data } = useSponsors()
  const tiers = ORDER.map((t) => ({ tier: t, list: (data ?? []).filter((s) => s.tier === t) })).filter((t) => t.list.length)

  return (
    <>
      <section className="relative isolate">
        {/* the picture: fixed to the screen, perfectly still while the logos scroll over it; the closing
            section and the footer (both solid) slide up over it at the end */}
        <div className="pointer-events-none fixed inset-0 -z-10" aria-hidden>
          <div className="absolute inset-0 bg-cover bg-[position:62%_center]" style={{ backgroundImage: `url(${IMG.sponsors.backdrop})` }} />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.55)_0%,rgba(0,0,0,.1)_28%,rgba(0,0,0,.05)_60%,rgba(0,0,0,.35)_100%)]" />
          {/* a soft shade behind the heading so it reads over the bright moon */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_38%_24%_at_50%_27%,rgba(0,0,0,.78),rgba(0,0,0,.35)_55%,transparent_80%)]" />
        </div>

        <div className="container-x min-h-[100svh] pt-28 pb-28 text-center sm:pt-32">
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}>
            <p className="text-[0.7rem] font-semibold tracking-[0.4em] text-amber-200 uppercase [text-shadow:0_1px_8px_#000]">Allies of the realm</p>
            <h1 className="mt-3 font-display text-[clamp(2.2rem,5vw,3.8rem)] leading-none tracking-[0.06em] text-white uppercase drop-shadow-[0_4px_24px_rgba(0,0,0,.9)]">Our Sponsors</h1>
            <Ornament className="mx-auto mt-5 w-56" />
            <p className="mx-auto mt-4 max-w-md text-[0.95rem] text-slate-200 [text-shadow:0_1px_10px_#000]">The houses that stand with Cognitia. Every banner here helps a builder take the field.</p>
          </motion.div>

          <div className="mt-14 space-y-14">
            {tiers.map(({ tier, list }, ti) => (
              <section key={tier} aria-label={TIER_LABELS[tier]}>
                <div className="mx-auto flex max-w-lg items-center gap-4">
                  <span className="h-px flex-1 bg-gradient-to-r from-transparent to-amber-200/60" aria-hidden />
                  <h2 className="font-display text-sm tracking-[0.32em] text-amber-100 uppercase [text-shadow:0_1px_8px_#000]">{TIER_LABELS[tier]}</h2>
                  <span className="h-px flex-1 bg-gradient-to-l from-transparent to-amber-200/60" aria-hidden />
                </div>
                <ul className="mt-6 flex flex-wrap items-center justify-center gap-4 sm:gap-6">
                  {list.map((s, i) => (
                    <motion.li key={s.id} initial={{ opacity: 0, y: 22, scale: 0.95 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} viewport={{ once: true }} transition={{ duration: 0.7, delay: ti * 0.06 + i * 0.07, ease: [0.22, 1, 0.36, 1] }}>
                      <div className="sponsor-float" style={{ animationDelay: `${(ti * 0.9 + i * 0.6) % 4}s` }}>
                        <LogoTile s={s} />
                      </div>
                    </motion.li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </section>

      <section className="relative -mb-16 border-t border-gold-400/20 bg-ink-950 pt-20 pb-36 shadow-[0_-30px_60px_-20px_rgba(0,0,0,.8)]">
        <div className="container-x">
        <div className="mx-auto grid max-w-5xl items-center gap-10 rounded-3xl border border-gold-400/20 bg-gradient-to-br from-ink-900 to-ink-950 p-8 sm:p-12 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="text-[0.7rem] font-semibold tracking-[0.32em] text-gold-400 uppercase">Partner with Cognitia</p>
            <h2 className="mt-2 font-display text-[clamp(1.6rem,2.6vw,2.2rem)] tracking-[0.05em] uppercase">Raise your banner</h2>
            <p className="mt-3 max-w-xl text-parchment-300">Put your brand in front of thousands of builders across every school of LPU. Write to us about title, event and media partnerships.</p>
            <a href={`mailto:${FEST.contact.sponsorEmail}?subject=Cognitia sponsorship enquiry`} className="btn-ornate is-solid mt-7">
              <Mail className="size-4" aria-hidden /> {FEST.contact.sponsorEmail}
            </a>
          </div>
          <ul className="grid gap-3 text-left">
            {[
              ['On stage', 'Your name on the banners, the stage and the opening and closing ceremonies.'],
              ['In the arena', 'Present an event, set a challenge, judge it and meet the builders who win it.'],
              ['Online', 'Your logo here and across Cognitia’s pages, posts and passes.'],
            ].map(([t, d]) => (
              <li key={t} className="rounded-2xl border border-gold-400/15 bg-black/30 p-4">
                <p className="font-display text-sm tracking-[0.2em] text-gold-200 uppercase">{t}</p>
                <p className="mt-1 text-sm text-parchment-300">{d}</p>
              </li>
            ))}
          </ul>
        </div>
        </div>
      </section>
    </>
  )
}

const SIZE: Record<SponsorTier, string> = {
  title: 'h-36 w-[min(88vw,420px)]',
  'powered-by': 'h-28 w-64',
  platinum: 'h-24 w-56',
  gold: 'h-24 w-52',
  silver: 'h-20 w-44',
  media: 'h-20 w-44',
  associate: 'h-20 w-40',
}

/** A frosted plate carrying the sponsor's logo, or a placeholder mark and name until the logo arrives. */
function LogoTile({ s }: { s: Sponsor }) {
  const big = s.tier === 'title'
  return (
    <a
      href={s.website}
      target="_blank"
      rel="noreferrer"
      aria-label={`${s.name} (opens their website)`}
      className={cn(
        'group relative grid place-items-center overflow-hidden rounded-2xl border border-white/15 bg-black/70 px-6 shadow-[0_20px_50px_-20px_rgba(0,0,0,.95)] transition duration-300 hover:-translate-y-1 hover:border-amber-200/70 hover:shadow-[0_24px_60px_-18px_rgba(0,0,0,.95),0_0_40px_-10px_rgba(255,214,140,.35)]',
        big && 'border-amber-200/40 shadow-[0_30px_80px_-24px_rgba(0,0,0,.95),0_0_60px_-20px_rgba(255,220,170,.35)]',
        SIZE[s.tier],
      )}
    >
      {/* a gold hairline along the top edge, and a sheen that sweeps across on hover */}
      <span className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-amber-200/70 to-transparent" aria-hidden />
      <span className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/10 to-transparent transition-transform duration-700 group-hover:translate-x-[300%]" aria-hidden />
      {s.logo ? (
        <img src={s.logo} alt={s.name} className="max-h-[70%] max-w-[85%] object-contain" />
      ) : (
        <span className="flex items-center gap-3">
          <PlaceholderMark seed={s.id} big={big} />
          <span className={cn('text-left font-display leading-tight tracking-[0.06em] text-parchment-50 uppercase', big ? 'text-2xl' : 'text-sm')}>{s.name}</span>
        </span>
      )}
    </a>
  )
}

/** a stand-in logo mark: a simple geometric badge that differs per sponsor */
function PlaceholderMark({ seed, big }: { seed: string; big?: boolean }) {
  const n = [...seed].reduce((a, c) => a + c.charCodeAt(0), 0)
  const hue = (n * 47) % 360
  const shape = n % 3
  const sz = big ? 52 : 34
  return (
    <svg width={sz} height={sz} viewBox="0 0 40 40" aria-hidden className="shrink-0">
      <defs>
        <linearGradient id={`pm-${seed}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={`hsl(${hue} 80% 62%)`} />
          <stop offset="100%" stopColor={`hsl(${(hue + 50) % 360} 85% 45%)`} />
        </linearGradient>
      </defs>
      {shape === 0 && <circle cx="20" cy="20" r="18" fill={`url(#pm-${seed})`} />}
      {shape === 1 && <rect x="3" y="3" width="34" height="34" rx="9" fill={`url(#pm-${seed})`} />}
      {shape === 2 && <path d="M20 2 L38 20 L20 38 L2 20Z" fill={`url(#pm-${seed})`} />}
      <path d="M13 21 L18 26 L28 14" stroke="#fff" strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity=".9" />
    </svg>
  )
}

/** a thin gold rule with a diamond at its centre */
function Ornament({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-2', className)} aria-hidden>
      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-amber-200/80" />
      <span className="size-1.5 rotate-45 bg-amber-200" />
      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-amber-200/80" />
    </div>
  )
}
