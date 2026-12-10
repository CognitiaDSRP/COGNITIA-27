import { motion } from 'framer-motion'
import { ArrowUpRight, CalendarDays, Clock, Download, MapPin, Users } from 'lucide-react'
import { categoryMeta } from '../../config/categories'
import { houseOf } from '../../data/houses'
import { eventDownload, type FestEvent } from '../../data/events'
import { isTeamEvent, registrationWindow, teamRange, WINDOW_META } from '../../services/account'
import { fmtTime } from '../../utils/format'
import { WindowChip } from '../common/UI'
import { AddToCart } from '../cart/Cart'
import { usePhone } from '../../hooks/usePhone'

/** The event's poster: the small one for cards, the large one for the popup. */
export const eventImage = (e: FestEvent, size: 'card' | 'full' = 'card') => (size === 'card' ? e.poster_sm : e.poster)

const ist = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', ...o }).format(new Date(iso))

/**
 * Event card: poster with the fest and a date seal, then the name and its one-line description,
 * a row with the date and team size, time and venue, and the actions (the rulebook or
 * brochure download, Register, add to cart). Everything comes from src/data/events.json; the
 * whole card opens the event's popup and Register opens it at the registration box.
 * The entry fee is shown only in the event popup.
 */
export function EventCard({ event, onOpen }: { event: FestEvent; onOpen: (e: FestEvent, register?: boolean) => void }) {
  const w = registrationWindow(event)
  const meta = categoryMeta(event.category)
  const Icon = meta.icon
  const crest = houseOf(event.fest)?.crestSm
  const canRegister = WINDOW_META[w].canRegister
  const download = eventDownload(event)
  const phone = usePhone()

  if (phone)
    return (
      <article className="ph-plaque relative flex gap-3 p-2.5">
        <div className="relative w-[6.4rem] shrink-0 self-stretch overflow-hidden rounded-lg bg-blood-900">
          <motion.img layoutId={`event-img-${event.event_id}`} src={eventImage(event)} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
          <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-gradient-to-t from-black/90 to-transparent pt-4 pb-1 text-[0.55rem] font-semibold tracking-[0.16em] text-parchment-100 uppercase">
            {crest ? <img src={crest} alt="" className="-my-1 h-5 w-auto" /> : <Icon className="size-2.5" aria-hidden />} {meta.label}
          </span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <h3 className="min-w-0 font-display text-[1rem] leading-tight tracking-[0.04em] text-parchment-50 uppercase">
            <button type="button" onClick={() => onOpen(event)} className="text-left after:absolute after:inset-0 focus-visible:outline-none">
              {event.name}
            </button>
          </h3>
          <div className="mt-1.5 space-y-1 text-[0.78rem] text-parchment-300">
            <p className="flex min-w-0 items-center gap-1.5">
              <MapPin className="size-3.5 shrink-0 text-blood-400/75" aria-hidden />
              <span className="truncate">{event.venue}</span>
            </p>
            <p className="flex items-center gap-1.5">
              <CalendarDays className="size-3.5 shrink-0 text-blood-400/75" aria-hidden />
              {event.start_time ? (
                <span>
                  {ist(event.start_time, { day: 'numeric', month: 'short' })} · {fmtTime(event.start_time)}
                </span>
              ) : (
                'Date TBA'
              )}
            </p>
            <p className="flex items-center gap-1.5">
              <Users className="size-3.5 shrink-0 text-blood-400/75" aria-hidden />
              {isTeamEvent(event) ? `Team of ${teamRange(event)}` : 'Solo'}
              {w !== 'open' && <WindowChip window={w} className="ml-auto" />}
            </p>
          </div>
          <div className="mt-auto flex items-center justify-end gap-2 pt-2.5">
            {download && (
              <a
                href={download.href}
                download
                target="_blank"
                rel="noreferrer"
                aria-label={download.label}
                className="relative z-10 mr-auto inline-flex h-8 items-center gap-1 rounded-full border border-blood-500/45 px-2.5 text-[0.6rem] font-semibold tracking-[0.14em] text-parchment-100 uppercase"
              >
                <Download className="size-3.5" aria-hidden /> {download.label}
              </a>
            )}
            {canRegister && <AddToCart event={event} compact className="!size-8" />}
            <button type="button" onClick={() => onOpen(event, true)} disabled={!canRegister} className="ph-btn-red relative z-10 h-8 px-3.5 text-[0.64rem]">
              {canRegister ? 'Register' : WINDOW_META[w].label}
            </button>
          </div>
        </div>
      </article>
    )

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-blood-700/45 bg-gradient-to-b from-blood-900/70 via-ink-900/90 to-ink-950 shadow-[inset_0_1px_0_rgb(255_107_118/.12)] transition duration-300 hover:-translate-y-1 hover:border-blood-500/70 hover:shadow-[0_24px_55px_-26px_rgb(214_18_31/.6),inset_0_1px_0_rgb(255_107_118/.2)]">
      <div className="relative aspect-[16/9] overflow-hidden border-b border-blood-700/40 bg-blood-900">
        <motion.img layoutId={`event-img-${event.event_id}`} src={eventImage(event)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-blood-900/90 via-blood-900/5 to-transparent" aria-hidden />
        <div className="absolute inset-0 shadow-[inset_0_0_40px_rgb(11_6_6/.65)]" aria-hidden />
        <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-blood-500/40 bg-ink-950/85 px-2.5 py-1 text-[0.62rem] font-semibold tracking-[0.18em] text-parchment-100 uppercase backdrop-blur-sm">
          {crest ? <img src={crest} alt="" className="-my-1.5 h-6 w-auto" /> : <Icon className="size-3" aria-hidden />} {meta.label}
        </span>
        {/* date seal */}
        {event.start_time ? (
          <span className="absolute top-3 right-3 grid w-12 place-items-center rounded-lg border border-blood-500/50 bg-ink-950/90 py-1 text-center leading-none backdrop-blur-sm">
            <span className="font-display text-xl text-parchment-50">{ist(event.start_time, { day: 'numeric' })}</span>
            <span className="mt-0.5 text-[0.55rem] font-semibold tracking-[0.2em] text-blood-300 uppercase">{ist(event.start_time, { month: 'short' })}</span>
          </span>
        ) : (
          <span className="absolute top-3 right-3 rounded-lg border border-blood-500/50 bg-ink-950/80 px-2 py-1 text-[0.6rem] font-semibold tracking-[0.2em] text-blood-300 uppercase">TBA</span>
        )}
        {w !== 'open' && <WindowChip window={w} className="absolute bottom-3 left-3 bg-ink-950/80" />}
      </div>

      <div className="flex flex-1 flex-col px-5 pt-3 pb-5">
        <h3 className="font-display text-[1.15rem] leading-tight tracking-[0.04em] text-parchment-50 uppercase">
          <button type="button" onClick={() => onOpen(event)} className="text-left after:absolute after:inset-0 focus-visible:outline-none">
            {event.name}
          </button>
        </h3>
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-parchment-400 italic">{event.short_description ?? 'Full details coming soon.'}</p>

        {/* date and team size; the entry fee is shown only in the event popup */}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[0.82rem] text-parchment-200">
          {event.start_time && (
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="size-3.5 text-blood-400/85" aria-hidden />
              {ist(event.start_time, { day: 'numeric', month: 'short' })}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <Users className="size-3.5 text-blood-400/85" aria-hidden />
            {isTeamEvent(event) ? teamRange(event) : 'Solo'}
          </span>
        </div>
        <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1.5 text-[0.8rem] text-parchment-400">
          {event.start_time && (
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-3.5 text-blood-400/75" aria-hidden />
              {fmtTime(event.start_time)}
              {event.end_time && ` – ${fmtTime(event.end_time)}`}
            </span>
          )}
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <MapPin className="size-3.5 shrink-0 text-blood-400/75" aria-hidden />
            <span className="truncate">{event.venue}</span>
          </span>
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-blood-700/35 pt-4">
          {download ? (
            <a
              href={download.href}
              download
              target="_blank"
              rel="noreferrer"
              className="relative z-10 inline-flex h-9 items-center gap-1.5 rounded-full border border-blood-500/45 px-3.5 text-[0.66rem] font-semibold tracking-[0.16em] text-parchment-100 uppercase transition hover:border-blood-300 hover:bg-blood-900/50 hover:text-parchment-50"
            >
              <Download className="size-3.5" aria-hidden /> {download.label}
            </a>
          ) : (
            <span className="inline-flex items-center gap-1 text-[0.66rem] font-semibold tracking-[0.18em] text-parchment-400 uppercase transition group-hover:text-blood-300">
              Details <ArrowUpRight className="size-3.5" aria-hidden />
            </span>
          )}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onOpen(event, true)}
              disabled={!canRegister}
              className="relative z-10 inline-flex h-9 items-center rounded-full bg-gradient-to-b from-blood-500 to-blood-700 px-5 text-[0.7rem] font-bold tracking-[0.18em] text-parchment-50 uppercase shadow-[0_6px_18px_-8px_rgb(214_18_31/.8)] transition hover:from-blood-400 hover:to-blood-600 disabled:cursor-not-allowed disabled:from-parchment-50/10 disabled:to-parchment-50/10 disabled:text-parchment-400 disabled:shadow-none"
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
    <div className="overflow-hidden rounded-xl border border-blood-700/40 bg-gradient-to-b from-blood-900/60 to-ink-950">
      <div className="skeleton aspect-[16/9] rounded-none" />
      <div className="p-5">
        <div className="skeleton h-5 w-3/4" />
        <div className="skeleton mt-3 h-3.5 w-full" />
        <div className="skeleton mt-2 h-3.5 w-2/3" />
        <div className="skeleton mt-6 h-9 w-28 rounded-full" />
      </div>
    </div>
  )
}
