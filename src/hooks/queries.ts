import { useQuery } from '@tanstack/react-query'
import { api } from '../services/api'
import { catalyst } from '../services/catalyst'
import { loadMyEntries } from '../services/account'
import { useAuth } from '../context/AuthContext'

/* live data from the Cognitia27 backend */

/** Events visitors can see: drafts stay hidden. */
export const useEvents = () =>
  useQuery({
    queryKey: ['events'],
    queryFn: async () => (await catalyst.events.list()).filter((e) => e.status !== 'draft'),
  })
export const useFacilities = () => useQuery({ queryKey: ['facilities'], queryFn: catalyst.facilities.list })

export const useMyEntries = () => {
  const { user } = useAuth()
  return useQuery({ queryKey: ['mine', 'entries', user?.id], queryFn: () => loadMyEntries(user!), enabled: !!user })
}
export const useMyStays = () => {
  const { user } = useAuth()
  return useQuery({ queryKey: ['mine', 'stays', user?.id], queryFn: catalyst.facilities.mine, enabled: !!user })
}
export const useMyPayments = () => {
  const { user } = useAuth()
  return useQuery({ queryKey: ['mine', 'payments', user?.id], queryFn: catalyst.transactions.mine, enabled: !!user })
}

/* content the backend doesn't serve: kept in src/data */
export const useAnnouncements = () => useQuery({ queryKey: ['announcements'], queryFn: api.announcements })
export const useSponsors = () => useQuery({ queryKey: ['sponsors'], queryFn: api.sponsors })
export const useLeaderboard = () => useQuery({ queryKey: ['leaderboard'], queryFn: api.leaderboard })
