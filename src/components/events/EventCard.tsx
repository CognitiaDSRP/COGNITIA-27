import { motion } from 'framer-motion'
import { ArrowRight, ArrowUpRight, CalendarDays, Clock, Download, MapPin, Users } from 'lucide-react'
import { categoryMeta } from '../../config/categories'
import { eventDownload, type FestEvent } from '../../data/events'
import { houseInsignia } from '../../data/houseInsignia'
import { isTeamEvent, registrationWindow, teamRange, WINDOW_META } from '../../services/account'
import { fmtDate, fmtTime } from '../../utils/format'
import { AddToCart } from '../cart/Cart'
import '../ui/reading-morph-card.css'
import { WindowChip } from '../common/UI'
import { usePhone } from '../../hooks/usePhone'

export const eventImage = (e: FestEvent, size: 'card' | 'full' = 'card') => (size === 'card' ? e.poster_sm : e.poster)

export function EventCard({ event, onOpen }: { event: FestEvent; onOpen: (e: FestEvent, register?: boolean) => void }) {
  const window = registrationWindow(event)
  const { canRegister, label } = WINDOW_META[window]
  const { icon: Icon, label: fest } = categoryMeta(event.category)
  const crest = houseInsignia[event.fest]
  const download = eventDownload(event)
  const summary = event.short_description || event.description
  const phone = usePhone()

  /* phones: the compact row card (poster left, details right) in the same card art as the desktop card */
  if (phone)
    return (
      <article className="morph-compact">
        <div className="morph-compact-art">
          <motion.img layoutId={`event-img-${event.event_id}`} src={eventImage(event)} alt="" loading="lazy" decoding="async" />
          <span className="morph-crest morph-compact-crest">
            {crest ? <img src={crest.badge} alt="" width="22" height="25" loading="lazy" /> : <Icon aria-hidden />}
            {fest}
          </span>
        </div>
        <div className="morph-compact-body">
          <div className="morph-track">{event.track}</div>
          <h3 className="morph-compact-title">
            <button type="button" onClick={() => onOpen(event)}>{event.name}</button>
          </h3>
          <div className="morph-compact-facts">
            <span><MapPin aria-hidden /><span className="truncate">{event.venue}</span></span>
            <span><CalendarDays aria-hidden />{event.start_time ? `${fmtDate(event.start_time, { day: 'numeric', month: 'short' })} · ${fmtTime(event.start_time)}` : 'Date TBA'}</span>
            <span><Users aria-hidden />{isTeamEvent(event) ? `Team of ${teamRange(event)}` : 'Solo'}</span>
          </div>
          <div className="morph-compact-actions">
            {download && (
              <a href={download.href} download target="_blank" rel="noreferrer" aria-label={`${download.label} for ${event.name}`}>
                <Download aria-hidden />{download.label}
              </a>
            )}
            {canRegister && <AddToCart event={event} compact className="!size-8" />}
            <button type="button" onClick={() => onOpen(event, true)} disabled={!canRegister} className="morph-register btn-crimson">
              {canRegister ? 'Register' : label}
            </button>
          </div>
        </div>
      </article>
    )

  /* desktop: the earlier card layout (poster on top with the house and a date seal, then name, summary,
     facts and an action bar), drawn in the same card art as the phone card */
  return (
    <article className="morph-classic group">
      <div className="morph-classic-art">
        <motion.img layoutId={`event-img-${event.event_id}`} src={eventImage(event)} alt="" loading="lazy" decoding="async" />
        <span className="morph-crest morph-classic-crest">
          {crest ? <img src={crest.badge} alt="" width="26" height="30" loading="lazy" /> : <Icon aria-hidden />}
          {fest}
        </span>
        {event.start_time ? (
          <span className="morph-classic-seal">
            <span className="morph-classic-seal-day">{fmtDate(event.start_time, { day: 'numeric' })}</span>
            <span className="morph-classic-seal-month">{fmtDate(event.start_time, { month: 'short' })}</span>
          </span>
        ) : (
          <span className="morph-classic-seal morph-classic-seal-month">TBA</span>
        )}
        {window !== 'open' && <WindowChip window={window} className="absolute bottom-3 left-3 z-[1] bg-ink-950/80" />}
      </div>
      <div className="morph-classic-body">
        <div className="morph-track">{event.track}</div>
        <h3 className="morph-classic-title">
          <button type="button" onClick={() => onOpen(event)}>{event.name}</button>
        </h3>
        <p className="morph-classic-summary">{summary ?? 'Full details coming soon.'}</p>
        <div className="morph-classic-facts">
          <span><CalendarDays aria-hidden />{event.start_time ? fmtDate(event.start_time, { day: 'numeric', month: 'short' }) : 'Date TBA'}</span>
          <span><Users aria-hidden />{isTeamEvent(event) ? `Team of ${teamRange(event)}` : 'Solo'}</span>
          {event.start_time && <span><Clock aria-hidden />{fmtTime(event.start_time)}{event.end_time && ` – ${fmtTime(event.end_time)}`}</span>}
          <span className="min-w-0"><MapPin aria-hidden /><span className="truncate">{event.venue}</span></span>
        </div>
      </div>
      <div className="morph-actions">
        {download ? (
          <a href={download.href} download target="_blank" rel="noreferrer" aria-label={`${download.label} for ${event.name}`} className="relative z-[1]">
            <Download size={15} aria-hidden />{download.label}
          </a>
        ) : (
          <span className="inline-flex items-center gap-1 text-sm text-parchment-300">Details <ArrowUpRight size={14} aria-hidden /></span>
        )}
        <div className="relative z-[1] ml-auto flex items-center gap-2">
          {canRegister && <AddToCart event={event} compact />}
          <button type="button" onClick={() => onOpen(event, true)} disabled={!canRegister} className="morph-register btn-crimson">
            {canRegister ? 'Register' : label}{canRegister && <ArrowRight size={14} aria-hidden />}
          </button>
        </div>
      </div>
    </article>
  )
}

export function EventCardSkeleton() {
  return <div aria-hidden className="skeleton h-[10rem] rounded-2xl md:h-[26rem]" />
}
