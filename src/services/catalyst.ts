/**
 * Client for the Cognitia27 backend (FastAPI). Shapes mirror the
 * backend's app/schemas/*.py.
 *
 * Calls go to `${API_URL}/...`. In development API_URL is "/api", which Vite forwards to the
 * local backend (vite.config.ts). Production uses VITE_API_URL when configured, falling back
 * to the Railway backend; keep this site's origin in the backend's CORS_ORIGINS.
 *
 * Auth: Google ID token -> POST /auth/google -> Catalyst JWT, sent as `Authorization: Bearer`.
 */

export const API_URL = (import.meta.env.DEV
  ? '/api'
  : (import.meta.env.VITE_API_URL as string | undefined) || 'https://reasonable-rejoicing-production-1e5f403a.up.railway.app'
).replace(/\/$/, '')

export class ApiError extends Error {
  status: number
  fieldErrors?: Record<string, string>
  constructor(status: number, message: string, fieldErrors?: Record<string, string>) {
    super(message)
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

/* ---------- shapes ---------- */

export interface CUser {
  /** UUID */
  id: string
  uid: string | null
  email: string
  first_name: string
  last_name: string
  phone_number: string | null
  school_name: string | null
  /** university registration number; participants fill it in during onboarding */
  university_id?: string | null
  /** current year of study, 1 to 5 */
  year_of_study?: number | null
  role: 'user' | 'admin'
  account_status: string
}
/** What the API shows about other people (teammates). */
export interface CUserPublic {
  id: string
  first_name: string
  last_name: string
  role: string
}

export type CEventStatus = 'draft' | 'published' | 'cancelled' | 'completed'
export interface CEvent {
  event_id: number
  name: string
  description: string | null
  category: string
  rulebook_url: string | null
  poster_url: string | null
  venue: string
  start_time: string | null
  end_time: string | null
  registration_start_date: string | null
  registration_end_date: string | null
  min_team_size: number
  max_team_size: number
  status: CEventStatus
  whatsapp_group_link: string | null
  whatsapp_qr_url: string | null
  /** Decimal, e.g. "150.00" */
  fees: string
}

export type CRegStatus = 'awaiting_verification' | 'verified' | 'rejected'
/** GET /registrations/me */
export interface CMyRegistration {
  registration_id: number
  event_id: number
  event_name: string
  category: string
  registration_status: CRegStatus
  /** join_code is only shown to the team leader */
  team: { team_name: string; join_code: string | null } | null
}

/** GET /registrations/ (admin sees everyone's) */
export interface CRegistration {
  registration_id: number
  event_id: number
  user_id: string
  status: CRegStatus
}

export interface CTeam {
  id: number
  /** empty until the leader names the team in Manage Team */
  name: string | null
  /** only the team leader (and admins) see the join code */
  join_code: string | null
  event_id: number
  leader_id: string
  min_team_size: number
  max_team_size: number
  members_count: number
  is_valid: boolean
  members: CUserPublic[]
}

export interface CFacility {
  id: number
  name: string
  charges: string
  description: string | null
  duration_days: number
}
export interface CFacilityAvailed {
  id: number
  facility_id: number
  user_id: string
}

export interface CCheckout {
  order_id: string
  amount: string
  currency: string
  user: Record<string, string | null>
  events: { event_id: number; name: string; category: string; fee: string }[]
  /** external payment form (Google Form) where the screenshot can be uploaded, if configured */
  form_url: string | null
}
export type COrderStatus = 'pending' | 'awaiting_verification' | 'verified' | 'rejected'
export interface CTransaction {
  transaction_id: number
  user_id: string
  amount: string
  utr: string | null
  payment_image_url: string | null
  order_id: string
  order_status: COrderStatus
  timestamp: string
  /** set once an organiser reviews the payment */
  reviewed_by?: string | null
  reviewed_at?: string | null
  review_reason?: string | null
  payment_method?: string | null
}

/** GET /me/overview: everything the dashboard needs, in one request. */
export interface COverviewRegistration {
  registration_id: number
  event_id: number
  event_name: string
  category: string
  registration_status: CRegStatus
  team: CTeam | null
  /** true from the day of the event: team name and members can no longer change */
  team_locked: boolean
}
export interface COverview {
  user: CUser
  registrations: COverviewRegistration[]
  transactions: CTransaction[]
  stays: CFacilityAvailed[]
  facilities: CFacility[]
}

/* ---------- session token ---------- */

const TOKEN_KEY = 'cognitia.token'
export const token = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}
/** Called when the backend rejects the token, so the app can sign the user out. */
let onUnauthorized: () => void = () => {}
export const setUnauthorizedHandler = (fn: () => void) => {
  onUnauthorized = fn
}

/* ---------- transport ---------- */

const FIELD_LABELS: Record<string, string> = {
  phone_number: 'Phone number',
  school_name: 'College / school',
  utr: 'UTR',
  payment_image_url: 'Payment screenshot link',
  join_code: 'Join code',
  name: 'Team name',
}

/** Turns FastAPI errors ({detail: string} or {detail: [{loc, msg}]}) into an ApiError. */
function toError(status: number, body: unknown): ApiError {
  const detail = (body as { detail?: unknown })?.detail
  if (typeof detail === 'string') return new ApiError(status, detail)
  if (Array.isArray(detail)) {
    const fieldErrors: Record<string, string> = {}
    for (const d of detail as { loc?: (string | number)[]; msg?: string }[]) {
      const field = String(d.loc?.[d.loc.length - 1] ?? 'form')
      fieldErrors[field] = (d.msg ?? 'Invalid value').replace(/^Value error, /, '')
    }
    const first = Object.entries(fieldErrors)[0]
    return new ApiError(status, first ? `${FIELD_LABELS[first[0]] ?? 'Form'}: ${first[1]}` : 'Please check the form.', fieldErrors)
  }
  if (status >= 500) return new ApiError(status, 'The server hit a problem. Please try again in a moment.')
  return new ApiError(status, 'Something went wrong.')
}

async function call<T>(method: string, path: string, body?: unknown, auth = true): Promise<T> {
  if (!navigator.onLine) throw new ApiError(0, 'You appear to be offline.')
  const headers: Record<string, string> = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const t = auth ? token.get() : null
  if (t) headers.Authorization = `Bearer ${t}`
  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  } catch {
    throw new ApiError(0, 'Could not reach the Cognitia server. Check your connection and try again.')
  }
  if (res.status === 401 && t) {
    token.clear()
    onUnauthorized()
  }
  if (!res.ok) throw toError(res.status, await res.json().catch(() => null))
  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}

/** For lookups where the backend answers 404 to mean "none". */
async function listOrEmpty<T>(path: string): Promise<T[]> {
  try {
    return await call<T[]>('GET', path)
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return []
    throw e
  }
}

/** Fetches every page of a paginated list (the API caps `limit` at 100). */
async function all<T>(path: string, auth = false): Promise<T[]> {
  const out: T[] = []
  for (let offset = 0; ; offset += 100) {
    const sep = path.includes('?') ? '&' : '?'
    const page = await call<T[]>('GET', `${path}${sep}limit=100&offset=${offset}`, undefined, auth)
    out.push(...page)
    if (page.length < 100 || offset > 2000) return out
  }
}

// FastAPI collection routes end in "/": without it the API redirects to its own host,
// which breaks through the dev proxy. Keep the trailing slashes.
export const catalyst = {
  auth: {
    google: (id_token: string) => call<{ access_token: string; token_type: string; user: CUser }>('POST', '/auth/google', { id_token }, false),
    me: () => call<CUser>('GET', '/auth/me'),
  },
  users: {
    updateMe: (p: { phone_number: string; school_name: string; first_name?: string; last_name?: string; university_id?: string; year_of_study?: number }) => call<CUser>('PATCH', '/users/me', p),
  },
  /** One call for the whole dashboard: profile, registrations with teams, payments, stays. */
  me: {
    overview: () => call<COverview>('GET', '/me/overview'),
  },
  registrations: {
    mine: () => call<CMyRegistration[]>('GET', '/registrations/me'),
    /** free events only; paid events go through checkout */
    create: (event_id: number) => call<{ registration_id: number; event_id: number; user_id: string; status: CRegStatus }>('POST', '/registrations/', { event_id }),
    remove: (registration_id: number) => call<void>('DELETE', `/registrations/${registration_id}`),
  },
  teams: {
    mineAsLeader: () => call<CTeam[]>('GET', '/teams/me'),
    get: (id: number) => call<CTeam>('GET', `/teams/${id}`),
    create: (event_id: number, name?: string) => call<CTeam>('POST', '/teams/', { event_id, ...(name ? { name } : {}) }),
    join: (join_code: string) => call<CTeam>('POST', '/teams/join', { join_code }),
    rename: (id: number, name: string) => call<CTeam>('PATCH', `/teams/${id}`, { name }),
    transferLeader: (id: number, leader_id: string) => call<CTeam>('PATCH', `/teams/${id}/leader`, { leader_id }),
    removeMember: (id: number, user_id: string) => call<void>('DELETE', `/teams/${id}/members/${user_id}`),
    remove: (id: number) => call<void>('DELETE', `/teams/${id}`),
    /** team ids the user belongs to */
    membershipsOf: (user_id: string) => listOrEmpty<{ team_id: number; user_id: string }>(`/team-members/get_team_info_of_a_user/${user_id}?limit=100`),
  },
  facilities: {
    list: () => all<CFacility>('/facility/'),
    mine: () => all<CFacilityAvailed>('/facility-availed/', true),
    avail: (facility_id: number) => call<CFacilityAvailed>('POST', '/facility-availed/', { facility_id }),
    cancel: (record_id: number) => call<void>('DELETE', `/facility-availed/${record_id}`),
  },
  /** Organiser-only routes (role "admin"). */
  admin: {
    users: () => all<CUser>('/users/', true),
    setRole: (id: string, role: 'user' | 'admin') => call<CUser>('PATCH', `/users/${id}/role`, { role }),
    registrations: (eventId?: number) => all<CRegistration>(`/registrations/${eventId ? `?event_id=${eventId}` : ''}`, true),
    teams: (eventId?: number) => all<CTeam>(`/teams/${eventId ? `?event_id=${eventId}` : ''}`, true),
    transactions: (status?: COrderStatus) => all<CTransaction>(`/transactions/${status ? `?order_status=${status}` : ''}`, true),
    setPaymentStatus: (id: number, order_status: 'pending' | 'verified' | 'rejected', review_reason?: string) =>
      call<CTransaction>('PATCH', `/transactions/${id}/status`, { order_status, ...(review_reason ? { review_reason } : {}) }),
  },
  transactions: {
    mine: () => call<CTransaction[]>('GET', '/transactions/me'),
    checkout: (event_ids: number[], team_names: Record<number, string> = {}) => call<CCheckout>('POST', '/transactions/checkout', { event_ids, team_names }),
    submit: (p: { order_id: string; amount: string; utr: string; payment_image_url: string }) => call<CTransaction>('POST', '/transactions/submit', p),
  },
}
