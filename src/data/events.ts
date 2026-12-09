/**
 * The Cognitia 2027 event line-up. Everything the site shows about an event (name, descriptions,
 * poster, brochure, venue, date and time, team size, fee, whether registration is open) lives in
 * ./events.json, so the events, schedule and cart pages never call the backend for it.
 *
 * The backend only gets involved when someone registers: `event_id` in the JSON is the id of the
 * same event in the backend's events table (backend/scripts/seed_events.py creates them from a copy
 * of this file, so keep the two in step when an event is added or changed).
 *
 * Posters: public/images/events/<id>.webp (popup) and <id>-sm.webp (cards).
 * Brochures: public/rulebooks/<id>.pdf. Put the real rulebook PDF next to it and set `rulebook_url`
 * to switch the button from "Brochure" to "Rulebook".
 */
import type { CEvent } from '../services/catalyst'
import raw from './events.json'

export interface FestEventJson {
  /** stable text id, e.g. "aerion-drone" */
  id: string
  /** id of the event in the backend (used only to register) */
  event_id: number
  name: string
  /** Aerion, Aurelia, Cognis or Mechatron */
  fest: string
  /** Hardware, Software or General */
  category: string
  short_description: string | null
  description: string | null
  unstop_url: string | null
  rulebook_url: string | null
  brochure_url: string | null
  poster: string
  poster_sm: string
  venue: string
  /** YYYY-MM-DD (IST) */
  date: string
  start_time: string
  end_time: string
  /** the master document marked the time as a placeholder */
  time_is_tentative: boolean
  min_team_size: number
  max_team_size: number
  fees: number
  /** open: registrations open now; closed; upcoming; cancelled; completed */
  status: 'open' | 'closed' | 'upcoming' | 'cancelled' | 'completed'
}

/** When online registration opens for every event; it closes when the event starts. */
export const REGISTRATION_OPENS = '2026-12-01T00:00:00+05:30'

/** An event as the site uses it: the backend's event shape plus the line-up's extra fields. */
export type FestEvent = CEvent & {
  slug: string
  fest: string
  track: string
  short_description: string | null
  brochure_url: string | null
  unstop_url: string | null
  poster: string
  poster_sm: string
  time_is_tentative: boolean
}

const STATUS: Record<FestEventJson['status'], CEvent['status']> = {
  open: 'published',
  upcoming: 'published',
  closed: 'published',
  cancelled: 'cancelled',
  completed: 'completed',
}

function toEvent(e: FestEventJson): FestEvent {
  const closed = e.status === 'closed'
  const upcoming = e.status === 'upcoming'
  return {
    event_id: e.event_id,
    slug: e.id,
    name: e.name,
    description: e.description,
    short_description: e.short_description,
    // the fest is what the site groups events by; Hardware / Software is the track
    category: e.fest,
    fest: e.fest,
    track: e.category,
    rulebook_url: e.rulebook_url,
    brochure_url: e.brochure_url,
    unstop_url: e.unstop_url,
    poster_url: e.poster,
    poster: e.poster,
    poster_sm: e.poster_sm,
    venue: e.venue,
    start_time: e.start_time,
    end_time: e.end_time,
    time_is_tentative: e.time_is_tentative,
    registration_start_date: upcoming ? null : REGISTRATION_OPENS,
    // "closed" ends the window now; otherwise registration runs until the event starts
    registration_end_date: closed ? REGISTRATION_OPENS : e.start_time,
    min_team_size: e.min_team_size,
    max_team_size: e.max_team_size,
    status: STATUS[e.status],
    whatsapp_group_link: null,
    whatsapp_qr_url: null,
    fees: e.fees.toFixed(2),
  }
}

export const EVENTS: FestEvent[] = (raw as FestEventJson[]).map(toEvent)

const BY_ID = new Map(EVENTS.map((e) => [e.event_id, e]))
/** The line-up entry for a backend event id. */
export const eventById = (id: number) => BY_ID.get(id)

/** The fests, in the order they appear in the line-up. */
export const FESTS = [...new Set(EVENTS.map((e) => e.fest))]

/** The download for an event: its rulebook if there is one, else its brochure. */
export const eventDownload = (e: Partial<Pick<FestEvent, 'rulebook_url' | 'brochure_url'>>) =>
  e.rulebook_url ? { href: e.rulebook_url, label: 'Rulebook' } : e.brochure_url ? { href: e.brochure_url, label: 'Brochure' } : null
