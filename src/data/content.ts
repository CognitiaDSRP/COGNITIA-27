import { FEST } from '../config/fest'
import type { Announcement, Ceremony, FAQ, LeaderboardEntry, Sponsor } from '../types'

// Content the Catalyst backend doesn't serve (yet). Edit here.

const t = (day: number, time: string) => {
  const date = new Date(`${FEST.startDate.slice(0, 10)}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + day - 1)
  return `${date.toISOString().slice(0, 10)}T${time}:00+05:30`
}

/** Fest moments that aren't competitions, shown on the schedule beside the events. TO CONFIRM: times. */
export const CEREMONIES: Ceremony[] = [
  { id: 's1', start: t(1, '09:00'), end: t(1, '10:00'), title: 'Opening Ceremony: Raising of the Banners', venue: "King's Landing · Main Stage", kind: 'Ceremony' },
  { id: 's2', start: t(1, '18:00'), end: t(1, '19:00'), title: 'Keynote: Building for the Next Decade', venue: "King's Landing · Main Stage", kind: 'Talk' },
  { id: 's3', start: t(2, '19:00'), end: t(2, '22:00'), title: 'Feast of Houses: Cultural Night', venue: "King's Landing · Main Stage", kind: 'Cultural' },
  { id: 's4', start: t(3, '18:30'), end: t(3, '20:30'), title: 'Closing Ceremony & Crowning of the Winning House', venue: "King's Landing · Main Stage", kind: 'Ceremony' },
]

export const ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'a1',
    title: 'Registrations are open for all events',
    body: 'The gates of the realm are open. Register for events from the Events page before the deadlines close.',
    kind: 'info',
    date: '2026-12-01T10:00:00+05:30',
    pinned: true,
    link: { label: 'Browse events', to: '/events' },
  },
  {
    id: 'a2',
    title: 'Robowars registration closes on 10 Feb',
    body: 'Only a few slots remain in the Dragon Pit. Submit bot specifications along with your registration.',
    kind: 'deadline',
    date: '2027-01-25T10:00:00+05:30',
    link: { label: 'Browse events', to: '/events' },
  },
  {
    id: 'a3',
    title: 'Design Duel moves to the Citadel Design Studio',
    body: 'The Sigil Design Duel will now be held at the Citadel Design Studio instead of Lab 2.',
    kind: 'venue',
    date: '2027-02-02T10:00:00+05:30',
  },
  {
    id: 'a4',
    title: 'Carry your LPU ID card on all three days',
    body: 'Entry at the Royal Gate requires a valid university ID. Your registrations are listed on your profile.',
    kind: 'urgent',
    date: '2027-02-10T10:00:00+05:30',
  },
]

export const SPONSORS: Sponsor[] = [
  // TO CONFIRM: approved sponsors and their tiers. Only tiers present here are shown.
  { id: 'title-sponsor', name: 'Title Sponsor', tier: 'title', description: 'Title sponsor of Cognitia 2027.', website: 'https://example.com' },
  { id: 'powered-by', name: 'Powered-by Partner', tier: 'powered-by', description: 'Powering the Iron Throne Hackathon.', website: 'https://example.com' },
  { id: 'gold-1', name: 'Gold Partner', tier: 'gold', description: 'Gold partner.', website: 'https://example.com' },
  { id: 'gold-2', name: 'Gold Partner II', tier: 'gold', description: 'Gold partner.', website: 'https://example.com' },
  { id: 'media-1', name: 'Media Partner', tier: 'media', description: 'Official media partner.', website: 'https://example.com' },
]

export const TIER_LABELS: Record<Sponsor['tier'], string> = {
  title: 'Title Sponsor',
  'powered-by': 'Powered By',
  platinum: 'Platinum Partners',
  gold: 'Gold Partners',
  silver: 'Silver Partners',
  media: 'Media Partners',
  associate: 'Associate Partners',
}

export const GENERAL_FAQS: FAQ[] = [
  { q: 'Who can participate in Cognitia?', a: 'Cognitia is an inter-school techfest. Students from every school of Lovely Professional University can take part.' },
  { q: 'Is registration free?', a: 'Creating your Cognitia account is free. Some events have an entry fee, shown on the event page; you pay by UPI and enter the transaction reference (UTR).' },
  { q: 'What are the houses?', a: 'Cognitia has four houses: Aerion, Aurelia, Cognis and Mechatron. Every event belongs to one house, and you can register for events from any of them.' },
  { q: 'Can I take part in more than one event?', a: 'Yes, as long as the event timings do not clash. Check the Schedule before registering.' },
  { q: 'Where do I check in?', a: 'At the Royal Gate (main entrance). Bring your university ID; your registrations are on your profile.' },
]

export const LEADERBOARD: LeaderboardEntry[] = [
  // Results go live after the fest.
]

export const HOUSE_POINTS: { house: string; points: number }[] = [
  { house: 'lionheart', points: 0 },
  { house: 'winterfell', points: 0 },
  { house: 'dragonfire', points: 0 },
  { house: 'greydepth', points: 0 },
  { house: 'baratheon', points: 0 },
  { house: 'rosevale', points: 0 },
  { house: 'riverrun', points: 0 },
]
