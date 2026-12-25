/**
 * Accounts, registrations, teams, stays and payments on top of the Cognitia27 API.
 *
 * How the backend works:
 * - Sign-in is Google only. The ID token is exchanged for a Catalyst JWT.
 * - Phone and college must be filled in (PATCH /users/me) before any registration.
 * - Event details live in the frontend (src/data/events.json); only registering touches the backend.
 * - Free events: POST /registrations. For team events the backend also creates a team led by
 *   the registrant, with no name yet and a 7-character join code; the name is added in Manage Team.
 * - Paid events: POST /transactions/checkout -> order, then POST /transactions/submit with the
 *   UTR and a link to the payment screenshot. Registration (and team) is created on submit and
 *   stays "awaiting_verification" until an admin or the Apps Script verifies the payment.
 * - Joining a team: the joiner registers for the event too, then POST /teams/join with the code.
 *   Because registering already gave them a solo team, that team is disbanded first.
 */
import { ApiError, catalyst, token, type CCheckout, type CEvent, type CMyRegistration, type COverview, type CTeam, type CUser } from './catalyst'
import { eventById, type FestEvent } from '../data/events'

/** Schools a participant can pick during onboarding and in Edit details (LPU's 26 schools, Pratik's list). */
export const SCHOOLS = [
  'Lovely School of Architecture & Design',
  'Mittal School of Business',
  'School of Agriculture',
  'School of AI and Emerging Technologies',
  'School of Allied and Healthcare Sciences',
  'School of Bio Engineering and Biosciences',
  'School of Chemical Engineering and Physical Sciences',
  'School of Civil Engineering',
  'School of Computer Applications',
  'School of Computer Science and Engineering',
  'School of Computing and Artificial Intelligence',
  'School of Design (Interior & Product Design)',
  'School of Design (Fashion Design & Technology)',
  'School of Design (Multimedia)',
  'School of Education',
  'School of Education (Physical Education)',
  'School of Electronics and Electrical Engineering',
  'School of Hotel Management and Tourism',
  'School of Law',
  'School of Liberal and Creative Arts (Film, Theatre and Music)',
  'School of Liberal and Creative Arts (Fine Arts)',
  'School of Liberal and Creative Arts (Journalism and Mass Communication)',
  'School of Liberal and Creative Arts (Social Sciences & Languages)',
  'School of Mechanical Engineering',
  'School of Pharmaceutical Sciences',
  'School of Polytechnic',
] as const
/** Year of study choices (the backend accepts 1 to 5). */
export const YEARS = [1, 2, 3, 4, 5] as const
export const yearLabel = (y: number) => `${y}${['st', 'nd', 'rd'][y - 1] ?? 'th'} year`

/** "School of Computer Science and Engineering" -> "Computer Science and Engineering", for tight spaces */
export const schoolShort = (s: string) => s.replace(/^(Lovely )?School of /, '')

/**
 * Onboarding is done once the participant has a name, a university ID, a school from the list, a year of study
 * and a phone number (the backend needs the phone before any registration).
 */
export const isProfileComplete = (u: CUser) =>
  // any saved school counts: people who signed up with an older list of schools are not sent back
  !!u.phone_number && !!u.school_name?.trim() &&
  // an older backend doesn't return university_id at all (participants can't set it there)
  (!('university_id' in u) || !!u.university_id?.trim()) && !!u.first_name?.trim() &&
  // a backend without the year column doesn't send the field at all; don't lock people out there
  (!('year_of_study' in u) || !!u.year_of_study)
/** Backend role: "admin" = Cognitia organiser / developer, "user" = participant. */
export const isAdmin = (u: CUser | null | undefined) => u?.role === 'admin'

export const accountService = {
  async me(): Promise<CUser | null> {
    if (!token.get()) return null
    try {
      return await catalyst.auth.me()
    } catch (e) {
      if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
        token.clear()
        return null
      }
      throw e
    }
  },
  async signInWithGoogle(idToken: string): Promise<CUser> {
    const r = await catalyst.auth.google(idToken)
    token.set(r.access_token)
    return r.user
  },
  signOut() {
    token.clear()
  },
  completeProfile: (p: { fullName: string; universityId: string; school: string; year: number; phone: string }) => {
    const [first, ...rest] = p.fullName.trim().split(/\s+/)
    return catalyst.users.updateMe({
      phone_number: p.phone,
      school_name: p.school,
      first_name: first,
      last_name: rest.join(' '),
      university_id: p.universityId.trim().toUpperCase(),
      year_of_study: p.year,
    })
  },
}

/* ---------- my participation ---------- */

export interface MyEntry {
  registration: CMyRegistration
  event: FestEvent
  team?: CTeam
  isLeader: boolean
  /** from the day of the event the team name and members can't change */
  teamLocked: boolean
}

/** The person's registrations from the one overview call, joined to the event details in events.json. */
export function entriesFromOverview(o: COverview): MyEntry[] {
  return o.registrations
    .map((r): MyEntry | null => {
      const event = eventById(r.event_id)
      if (!event) return null
      const team = r.team ?? undefined
      const registration: CMyRegistration = {
        registration_id: r.registration_id,
        event_id: r.event_id,
        event_name: event.name,
        category: event.category,
        registration_status: r.registration_status,
        team: team ? { team_name: team.name ?? '', join_code: team.join_code } : null,
      }
      return { registration, event, team, isLeader: !team || team.leader_id === o.user.id, teamLocked: r.team_locked }
    })
    .filter((x): x is MyEntry => !!x)
    .sort((a, b) => (a.event.start_time ?? '').localeCompare(b.event.start_time ?? ''))
}

/* ---------- registering ---------- */

export type TeamChoice = { kind: 'solo' } | { kind: 'create'; name: string } | { kind: 'join'; code: string }

const myLedTeam = async (eventId: number) => (await catalyst.teams.mineAsLeader()).find((t) => t.event_id === eventId)

/** After registering (which gives a team event registrant their own team): rename it, or swap it for the team they're joining. */
async function settleTeam(event: CEvent, _me: CUser, choice: TeamChoice): Promise<CTeam | undefined> {
  if (!isTeamEvent(event) || choice.kind === 'solo') return undefined
  const own = await myLedTeam(event.event_id)
  if (choice.kind === 'create') {
    const name = choice.name.trim()
    if (own && name && own.name !== name) return catalyst.teams.rename(own.id, name)
    return own ?? catalyst.teams.create(event.event_id, name || undefined)
  }
  if (own && own.members_count === 1) await catalyst.teams.remove(own.id)
  try {
    return await catalyst.teams.join(choice.code.trim().toUpperCase())
  } catch (e) {
    // give them back a team of their own so they are not left without one
    await catalyst.teams.create(event.event_id).catch(() => {})
    if (e instanceof ApiError && e.status === 404) throw new ApiError(404, "That join code doesn't match any team. Check it with your team leader. You're registered with your own team for now; you can join from your profile.")
    if (e instanceof ApiError && e.status === 409) throw new ApiError(409, `${e.message}. You're registered with your own team for now.`)
    throw e
  }
}

/** Free event: register, then create/rename or join a team. */
export async function registerFree(event: CEvent, me: CUser, choice: TeamChoice) {
  // joining a team registers the member on the leader's entry (no separate registration, no payment)
  if (isTeamEvent(event) && choice.kind === 'join') return joinWithCode(choice.code)
  await catalyst.registrations.create(event.event_id).catch((e) => {
    if (e instanceof ApiError && e.status === 409 && /already/i.test(e.message)) throw new ApiError(409, 'You are already registered for this event.')
    throw e
  })
  return settleTeam(event, me, choice)
}

/**
 * Join a teammate's team with their code. The entry fee is paid once per team, by the leader, so a member
 * doesn't register or pay: the backend registers them on the leader's entry (same status as the leader's).
 */
export async function joinWithCode(code: string): Promise<CTeam> {
  try {
    return await catalyst.teams.join(code.trim().toUpperCase())
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) throw new ApiError(404, "That join code doesn't match any team. Check it with your team leader.")
    throw e
  }
}

/** Paid event, step 1: open an order for this event. */
export const startCheckout = (event: CEvent, choice: TeamChoice): Promise<CCheckout> =>
  catalyst.transactions.checkout([event.event_id], choice.kind === 'create' && choice.name.trim() ? { [event.event_id]: choice.name.trim() } : {})

/** Paid event, step 2: submit UTR + screenshot link; then join the team if they chose to. */
export async function submitPayment(order: CCheckout, utr: string, imageUrl: string, event: CEvent, me: CUser, choice: TeamChoice) {
  const t = await catalyst.transactions.submit({ order_id: order.order_id, amount: order.amount, utr: utr.trim().toUpperCase(), payment_image_url: imageUrl.trim() })
  let team: CTeam | undefined
  let teamError: string | undefined
  if (choice.kind === 'join') {
    try {
      team = await settleTeam(event, me, choice)
    } catch (e) {
      teamError = e instanceof ApiError ? e.message : 'Could not join the team.'
    }
  }
  return { transaction: t, team, teamError }
}

/* ---------- the cart: several events, one payment ---------- */

/**
 * The backend takes a whole cart in one order: POST /transactions/checkout with every paid event's id
 * (up to 20) and a team name for each new team; one UPI payment and one POST /transactions/submit then
 * registers the person for all of them (and creates their teams). Free events have no order: they are
 * registered one by one. Joining someone's team happens after registering, as for a single event.
 */
export type CartLine = { event: CEvent; choice: TeamChoice }

/** Open one order for every paid event in the cart. */
export const startCartCheckout = (paid: CartLine[]): Promise<CCheckout> =>
  catalyst.transactions.checkout(
    paid.map((l) => l.event.event_id),
    Object.fromEntries(paid.flatMap((l) => (l.choice.kind === 'create' && l.choice.name.trim() ? [[l.event.event_id, l.choice.name.trim()]] : []))),
  )

export type LineResult = { event: CEvent; ok: boolean; team?: CTeam; error?: string }

/** Register the free events of the cart, one by one; a failure on one does not stop the others. */
export async function registerFreeLines(free: CartLine[], me: CUser): Promise<LineResult[]> {
  const out: LineResult[] = []
  for (const l of free) {
    try {
      out.push({ event: l.event, ok: true, team: await registerFree(l.event, me, l.choice) })
    } catch (e) {
      out.push({ event: l.event, ok: false, error: e instanceof ApiError ? e.message : 'Could not register.' })
    }
  }
  return out
}

/** Submit the one payment for the cart's order, then join the teams the person chose to join. */
export async function submitCartPayment(order: CCheckout, utr: string, imageUrl: string, paid: CartLine[], me: CUser): Promise<LineResult[]> {
  await catalyst.transactions.submit({ order_id: order.order_id, amount: order.amount, utr: utr.trim().toUpperCase(), payment_image_url: imageUrl.trim() })
  const led = await catalyst.teams.mineAsLeader().catch(() => [] as CTeam[])
  const out: LineResult[] = []
  for (const l of paid) {
    if (l.choice.kind !== 'join') {
      out.push({ event: l.event, ok: true, team: led.find((t) => t.event_id === l.event.event_id) })
      continue
    }
    try {
      out.push({ event: l.event, ok: true, team: await settleTeam(l.event, me, l.choice) })
    } catch (e) {
      out.push({ event: l.event, ok: true, error: e instanceof ApiError ? e.message : 'Could not join the team.' })
    }
  }
  return out
}

/** Leave an event. A leader with teammates must disband (or hand over) first. */
export async function withdraw(entry: MyEntry, me: CUser, disbandTeam = false) {
  if (entry.team && entry.isLeader && entry.team.members_count > 1) {
    if (!disbandTeam) throw new ApiError(409, 'Your team still has members. Hand leadership to a teammate, or disband the team.')
    await catalyst.teams.remove(entry.team.id)
  }
  await catalyst.registrations.remove(entry.registration.registration_id)
  void me
}

/* ---------- helpers ---------- */

export const displayName = (u: Pick<CUser, 'first_name' | 'last_name'> & { email?: string }) =>
  `${u.first_name ?? ''} ${u.last_name ?? ''}`.trim() || u.email?.split('@')[0] || 'Participant'

/**
 * True while no real name has been given: empty (new teams start unnamed), or the placeholder
 * older registrations got ("<First Last>'s Team").
 */
export const isDefaultTeamName = (name: string | null | undefined) => !name?.trim() || /'s Team$/.test(name.trim())

/** Team name and members can be changed until the day of the event (IST). */
export function teamEditable(e: Pick<CEvent, 'start_time'>, now = Date.now()) {
  if (!e.start_time) return true
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(e.start_time))
  return now < Date.parse(`${day}T00:00:00+05:30`)
}

export const fee = (e: { fees: string } | { charges: string }) => Number('fees' in e ? e.fees : e.charges) || 0
export const isTeamEvent = (e: CEvent) => e.max_team_size > 1
export const teamRange = (e: Pick<CEvent, 'min_team_size' | 'max_team_size'>) =>
  e.min_team_size === e.max_team_size ? `${e.min_team_size}` : `${e.min_team_size}–${e.max_team_size}`

export type Window = 'open' | 'closing-soon' | 'upcoming' | 'closed' | 'cancelled' | 'completed'

export function registrationWindow(e: CEvent, now = Date.now()): Window {
  if (e.status === 'cancelled') return 'cancelled'
  if (e.status === 'completed') return 'completed'
  const start = e.registration_start_date ? Date.parse(e.registration_start_date) : null
  const end = e.registration_end_date ? Date.parse(e.registration_end_date) : null
  // the backend only accepts registrations for published events inside a set window
  if (e.status !== 'published' || !start || !end) return 'upcoming'
  if (now < start) return 'upcoming'
  if (now >= end) return 'closed'
  if (end - now < 3 * 86_400_000) return 'closing-soon'
  return 'open'
}

export const WINDOW_META: Record<Window, { label: string; tone: string; canRegister: boolean }> = {
  open: { label: 'Registrations open', tone: 'text-emerald-300 ring-emerald-400/40', canRegister: true },
  'closing-soon': { label: 'Closing soon', tone: 'text-amber-300 ring-amber-400/40', canRegister: true },
  upcoming: { label: 'Opens soon', tone: 'text-parchment-200 ring-parchment-400/40', canRegister: false },
  closed: { label: 'Registrations closed', tone: 'text-parchment-400 ring-parchment-500/40', canRegister: false },
  cancelled: { label: 'Cancelled', tone: 'text-blood-300 ring-blood-400/40', canRegister: false },
  completed: { label: 'Completed', tone: 'text-parchment-400 ring-parchment-500/40', canRegister: false },
}

export const REG_STATUS: Record<CMyRegistration['registration_status'], { label: string; tone: string }> = {
  verified: { label: 'Confirmed', tone: 'text-emerald-300 ring-emerald-400/40' },
  awaiting_verification: { label: 'Payment being verified', tone: 'text-amber-300 ring-amber-400/40' },
  rejected: { label: 'Payment rejected', tone: 'text-blood-300 ring-blood-400/40' },
}
