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
            <h1 className="mt-3 page-title text-white drop-shadow-[0_4px_24px_rgba(0,0,0,.9)]">Our Sponsors</h1>
            <p className="mx-auto mt-4 max-w-md text-[0.95rem] text-slate-200 [text-shadow:0_1px_10px_#000]">Festival partners and sponsors, by tier.</p>
          </motion.div>

          <div className="mt-14 space-y-14">
            {tiers.map(({ tier, list }) => (
              <section key={tier} aria-label={TIER_LABELS[tier]}>
                <div className="mx-auto flex max-w-lg items-center gap-4">
                  <span className="h-px flex-1 bg-gradient-to-r from-transparent to-amber-200/60" aria-hidden />
                  <h2 className="font-display text-base font-medium text-parchment-100 [text-shadow:0_1px_8px_#000]">{TIER_LABELS[tier]}</h2>
                  <span className="h-px flex-1 bg-gradient-to-l from-transparent to-amber-200/60" aria-hidden />
                </div>
                <ul className="mt-6 flex flex-wrap items-center justify-center gap-4 sm:gap-6">
                  {list.map((s) => (
                    <li key={s.id}><LogoTile s={s} /></li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </section>

      <section className="relative -mb-16 border-t border-gold-400/20 bg-ink-950 pt-20 pb-36 shadow-[0_-30px_60px_-20px_rgba(0,0,0,.8)]">
        <div className="container-x">
        <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)] items-center gap-7 rounded-3xl border border-gold-400/20 bg-ink-900 p-5 sm:gap-10 sm:p-12 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <div className="min-w-0">
            <h2 className="mt-2 font-display text-[clamp(1.6rem,2.6vw,2.2rem)] tracking-[0.05em] uppercase">Partner with Cognitia</h2>
            <p className="mt-3 max-w-xl text-parchment-300">Contact the organising team about title, event and media partnerships.</p>
            <a href={`mailto:${FEST.contact.sponsorEmail}?subject=Cognitia sponsorship enquiry`} className="btn-ornate is-solid mt-7 max-w-full !px-4 text-center">
              <Mail className="size-4 shrink-0" aria-hidden /> <span className="wrap-anywhere">{FEST.contact.sponsorEmail}</span>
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

/** Use the sponsor's name until its logo is available. */
function LogoTile({ s }: { s: Sponsor }) {
  const big = s.tier === 'title'
  return (
    <a
      href={s.website}
      target="_blank"
      rel="noreferrer"
      aria-label={`${s.name} (opens their website)`}
      className={cn(
        'grid place-items-center overflow-hidden rounded-lg border border-parchment-200/25 bg-ink-950/90 px-6 transition-colors hover:border-parchment-200/60',
        SIZE[s.tier],
      )}
    >
      {s.logo ? (
        <img src={s.logo} alt={s.name} className="max-h-[70%] max-w-[85%] object-contain" />
      ) : (
        <span className={cn('font-display leading-tight text-parchment-50', big ? 'text-2xl' : 'text-base')}>{s.name}</span>
      )}
    </a>
  )
}
