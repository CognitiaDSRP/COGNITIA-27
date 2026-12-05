import { motion } from 'framer-motion'
import { ArrowUpRight, Clock, MapPin, Users } from 'lucide-react'
import { categoryMeta } from '../../config/categories'
import { GALLERY } from '../../data/gallery'
import { fee, isTeamEvent, registrationWindow, teamRange, WINDOW_META } from '../../services/account'
import type { CEvent } from '../../services/catalyst'
import { cn, fmtTime, rupees } from '../../utils/format'
import { WindowChip } from '../common/UI'
import { AddToCart } from '../cart/Cart'

/** The event's poster, or (until posters are uploaded) a steady still from the film picked by its id. */
export const eventImage = (e: CEvent) => e.poster_url || GALLERY[e.event_id % GALLERY.length].src

const ist = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', ...o }).format(new Date(iso))

/**
 * Event card: poster with a date seal, then the name, a two-line teaser, time and place, team
 * size and fee, and a Register button. The whole card opens the event's popup; Register opens
 * it at the registration box. Every card has the same width in the grid.
 */
export function EventCard({ event, onOpen }: { event: CEvent; onOpen: (e: CEvent, register?: boolean) => void }) {
  const w = registrationWindow(event)
  const meta = categoryMeta(event.category)
  const Icon = meta.icon
  const price = fee(event)
  const canRegister = WINDOW_META[w].canRegister

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-gold-400/15 bg-ink-900/70 transition duration-300 hover:-translate-y-1 hover:border-gold-400/45 hover:shadow-[0_24px_50px_-28px_rgb(224_178_92/.45)]">
      <div className="relative h-44 overflow-hidden bg-ink-950 sm:h-48">
        <motion.img layoutId={`event-img-${event.event_id}`} src={eventImage(event)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900 via-ink-900/10 to-transparent" aria-hidden />
        <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-ink-950/85 px-2.5 py-1 text-[0.62rem] font-semibold tracking-[0.18em] text-gold-200 uppercase">
          <Icon className="size-3" aria-hidden /> {meta.label}
        </span>
        {/* date seal */}
        {event.start_time ? (
          <span className="absolute top-3 right-3 grid w-12 place-items-center rounded-lg border border-gold-400/40 bg-ink-950/90 py-1 text-center leading-none">
            <span className="font-display text-xl text-gold-100">{ist(event.start_time, { day: 'numeric' })}</span>
            <span className="mt-0.5 text-[0.55rem] font-semibold tracking-[0.2em] text-gold-400 uppercase">{ist(event.start_time, { month: 'short' })}</span>
          </span>
        ) : (
          <span className="absolute top-3 right-3 rounded-lg border border-gold-400/40 bg-ink-950/80 px-2 py-1 text-[0.6rem] font-semibold tracking-[0.2em] text-gold-300 uppercase">TBA</span>
        )}
        {w !== 'open' && <WindowChip window={w} className="absolute bottom-3 left-3 bg-ink-950/80" />}
      </div>

      <div className="flex flex-1 flex-col px-5 pt-3 pb-5">
        <h3 className="font-display text-[1.15rem] leading-tight tracking-[0.04em] text-parchment-50 uppercase">
          <button type="button" onClick={() => onOpen(event)} className="text-left after:absolute after:inset-0 focus-visible:outline-none">
            {event.name}
          </button>
        </h3>
        {event.description && <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-parchment-400">{event.description}</p>}

        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[0.82rem] text-parchment-300">
          {event.start_time && (
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-3.5 text-gold-400/80" aria-hidden />
              {fmtTime(event.start_time)}
            </span>
          )}
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <MapPin className="size-3.5 shrink-0 text-gold-400/80" aria-hidden />
            <span className="truncate">{event.venue}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Users className="size-3.5 text-gold-400/80" aria-hidden />
            {isTeamEvent(event) ? teamRange(event) : 'Solo'}
          </span>
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-gold-400/10 pt-4">
          <span className={cn('font-display text-lg', price ? 'text-parchment-50' : 'text-emerald-300')}>{rupees(price)}</span>
          <div className="flex items-center gap-2.5">
            <span className="hidden items-center gap-1 text-[0.66rem] font-semibold tracking-[0.18em] text-parchment-400 uppercase transition group-hover:text-gold-200 sm:inline-flex">
              Details <ArrowUpRight className="size-3.5" aria-hidden />
            </span>
            <button
              type="button"
              onClick={() => onOpen(event, true)}
              disabled={!canRegister}
              className="relative z-10 inline-flex h-9 items-center rounded-full bg-gold-400 px-5 text-[0.7rem] font-bold tracking-[0.18em] text-[#2a1606] uppercase transition hover:bg-gold-300 disabled:cursor-not-allowed disabled:bg-parchment-50/10 disabled:text-parchment-400"
            >
              {canRegister ? 'Register' : WINDOW_META[w].label}
            </button>
            {canRegister && <AddToCart event={event} compact />}
          </div>
        </div>
      </div>
    </article>
  )
}

export function EventCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-gold-400/15 bg-ink-900/60">
      <div className="skeleton h-44 rounded-none sm:h-48" />
      <div className="p-5">
        <div className="skeleton h-5 w-3/4" />
        <div className="skeleton mt-3 h-3.5 w-full" />
        <div className="skeleton mt-2 h-3.5 w-2/3" />
        <div className="skeleton mt-6 h-9 w-28 rounded-full" />
      </div>
    </div>
  )
}
