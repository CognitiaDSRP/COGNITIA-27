/**
 * Site content the backend doesn't serve yet (announcements, sponsors,
 * results). It lives in src/data; when the backend grows these endpoints, swap them in here.
 * Live data (accounts, events, registrations, teams, stays, payments) is in ./catalyst.ts.
 */
import { ANNOUNCEMENTS, HOUSE_POINTS, LEADERBOARD, SPONSORS } from '../data/content'

const serve = async <T,>(data: T): Promise<T> => structuredClone(data)

export const api = {
  announcements: () => serve(ANNOUNCEMENTS),
  sponsors: () => serve(SPONSORS),
  leaderboard: () => serve({ entries: LEADERBOARD, houses: HOUSE_POINTS }),
}
