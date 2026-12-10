import { motion } from 'framer-motion'
import { ArrowRight, CalendarDays, Check, Clock, Download, MapPin, Users } from 'lucide-react'
import { categoryMeta } from '../../config/categories'
import { eventDownload, type FestEvent } from '../../data/events'
import { houseOf } from '../../data/houses'
import { isTeamEvent, registrationWindow, teamRange, WINDOW_META } from '../../services/account'
import { fmtDate, fmtTime } from '../../utils/format'
import { AddToCart } from '../cart/Cart'
import { loginFor } from '../../utils/login'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useMyEntries } from '../../hooks/queries'
import ReadingMorphCard from '../ui/reading-morph-card'

export const eventImage = (e: FestEvent, size: 'card' | 'full' = 'card') => (size === 'card' ? e.poster_sm : e.poster)

export function EventCard({ event, onOpen }: { event: FestEvent; onOpen: (e: FestEvent, register?: boolean) => void }) {
  const window = registrationWindow(event)
  const { canRegister, label } = WINDOW_META[window]
  const { icon: Icon, label: fest } = categoryMeta(event.category)
  const crest = houseOf(event.fest)?.crestSm
  const download = eventDownload(event)
  const summary = event.short_description || event.description
  const { user, loading } = useAuth()
  const nav = useNavigate()
  // Register needs an account: signed-out visitors go to sign in first, then come back to this event
  const register = () => (loading ? undefined : user ? onOpen(event, true) : nav(loginFor(event.event_id)))
  // already in: the card says so (and opens the event's details) instead of offering the cart again
  const { data: mine } = useMyEntries()
  const registered = !!mine?.some((m) => m.event.event_id === event.event_id)

  return (
    <ReadingMorphCard
      title={event.name}
      track={event.track}
      crest={<>{crest ? <img src={crest} alt="" width="32" height="36" loading="lazy" /> : <Icon aria-hidden />}{fest}</>}
      artwork={<motion.img layoutId={`event-img-${event.event_id}`} src={eventImage(event)} alt="" loading="lazy" decoding="async" />}
      onOpen={() => onOpen(event)}
      details={<>
        {summary && <p className="morph-summary">{summary}</p>}
        {event.venue && <p className="morph-venue"><MapPin size={14} aria-hidden />{event.venue}</p>}
      </>}
      facts={<>
        <span><CalendarDays aria-hidden />{event.start_time ? fmtDate(event.start_time, { day: 'numeric', month: 'short' }) : 'Date TBA'}</span>
        {event.start_time && <span><Clock aria-hidden />{fmtTime(event.start_time)}{event.end_time && ` – ${fmtTime(event.end_time)}`}</span>}
        <span><Users aria-hidden />{isTeamEvent(event) ? `Team of ${teamRange(event)}` : 'Solo'}</span>
      </>}
      actions={<>
        {download && (
          <a href={download.href} download target="_blank" rel="noreferrer" aria-label={`${download.label} for ${event.name}`}>
            <Download size={15} aria-hidden />{download.label}
          </a>
        )}
        <div className="ml-auto flex items-center gap-2">
          {registered ? (
            <button type="button" onClick={() => onOpen(event)} className="morph-register morph-registered" aria-label={`Registered for ${event.name}. Open the details`}>
              <Check size={15} aria-hidden />Registered
            </button>
          ) : (
            <>
              {canRegister && <AddToCart event={event} compact />}
              <button type="button" onClick={register} disabled={!canRegister} className="morph-register btn-crimson">
                {canRegister ? 'Register' : label}{canRegister && <ArrowRight size={14} aria-hidden />}
              </button>
            </>
          )}
        </div>
        {window === 'closing-soon' && !registered && <span className="basis-full text-right text-xs text-gold-200">{label}</span>}
      </>}
    />
  )
}

export function EventCardSkeleton() {
  return <div aria-hidden className="skeleton h-[23.5rem] rounded-2xl" />
}
