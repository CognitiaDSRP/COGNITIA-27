/** The sign-in page, returning to this event's details afterwards. */
export const loginFor = (eventId: number | string) => `/login?next=${encodeURIComponent(`/events?e=${eventId}`)}`
