/** Types for site content that doesn't come from the Catalyst backend. API shapes live in services/catalyst.ts. */

export interface FAQ {
  q: string
  a: string
}

export interface Ceremony {
  id: string
  start: string
  end: string
  title: string
  venue: string
  kind: 'Ceremony' | 'Talk' | 'Cultural'
}

export type AnnouncementKind = 'urgent' | 'deadline' | 'venue' | 'info'

export interface Announcement {
  id: string
  title: string
  body: string
  kind: AnnouncementKind
  date: string
  pinned?: boolean
  link?: { label: string; to: string }
}

export type SponsorTier = 'title' | 'powered-by' | 'platinum' | 'gold' | 'silver' | 'media' | 'associate'

export interface Sponsor {
  id: string
  name: string
  tier: SponsorTier
  /** optional logo (public path or URL); the banner shows the name when there is none */
  logo?: string
  description: string
  website: string
}

export interface House {
  id: string
  name: string
  domain: string
  motto: string
  colors: [string, string]
  emblem: string
  description: string
}

export interface LeaderboardEntry {
  rank: number
  name: string
  institution: string
  score: number
  event: string
}
