import { useQuery } from '@tanstack/react-query'
import { api } from '../services/api'
import { catalyst, type COverview } from '../services/catalyst'
import { entriesFromOverview } from '../services/account'
import { useAuth } from '../context/AuthContext'
import { EVENTS } from '../data/events'

/**
 * Events, the schedule, sponsors and the gallery come from files in src/data and never call the
 * backend. Signed-in data comes from one call, GET /me/overview, kept in the cache: switching
 * pages and coming back to the dashboard reuses it, and it is fetched again only after the person
 * changes something (every mutation invalidates the ['mine'] queries) or signs in again.
 */
export const useEvents = () =>
  useQuery({ queryKey: ['events'], queryFn: () => EVENTS, initialData: EVENTS, staleTime: Infinity, gcTime: Infinity })

/** How long the dashboard data is reused before a background refresh (changes refresh it at once). */
const OVERVIEW_FRESH = 10 * 60_000

/**
 * `passive`: use the overview if it is already in the cache, but don't fetch it. The events page,
 * its popup and the cart drawer are passive, so browsing events never calls the backend; it is
 * called when the person registers or opens their dashboard.
 */
const useOverview = <T,>(select: (o: COverview) => T, passive = false) => {
  const { user, setUser } = useAuth()
  return useQuery({
    queryKey: ['mine', 'overview', user?.id],
    queryFn: async () => {
      const o = await catalyst.me.overview()
      // the overview carries the profile too: keep the remembered user fresh without another call
      if (JSON.stringify(o.user) !== JSON.stringify(user)) setUser(o.user)
      return o
    },
    enabled: !!user && !passive,
    staleTime: OVERVIEW_FRESH,
    select,
  })
}

const pickEntries = (o: COverview) => entriesFromOverview(o)
const pickPayments = (o: COverview) => o.transactions
const pickStays = (o: COverview) => o.stays
const pickFacilities = (o: COverview) => o.facilities

/* all four read the same cached overview: one request between them */
export const useMyEntries = (opts?: { passive?: boolean }) => useOverview(pickEntries, opts?.passive)
export const useMyPayments = () => useOverview(pickPayments)
export const useMyStays = () => useOverview(pickStays)
/** the stay and meal-pass catalogue; it rides along with the overview for signed-in visitors */
export const useFacilities = () => {
  const { user } = useAuth()
  const viaOverview = useOverview(pickFacilities)
  const anon = useQuery({ queryKey: ['facilities'], queryFn: catalyst.facilities.list, enabled: !user, staleTime: OVERVIEW_FRESH })
  return user ? viaOverview : anon
}

/* content the backend doesn't serve: kept in src/data */
export const useAnnouncements = () => useQuery({ queryKey: ['announcements'], queryFn: api.announcements, staleTime: Infinity })
export const useSponsors = () => useQuery({ queryKey: ['sponsors'], queryFn: api.sponsors, staleTime: Infinity })
export const useLeaderboard = () => useQuery({ queryKey: ['leaderboard'], queryFn: api.leaderboard, staleTime: Infinity })
