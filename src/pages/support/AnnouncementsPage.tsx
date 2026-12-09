import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, BellOff, Clock, Info, MapPin, Pin } from 'lucide-react'
import { useAnnouncements } from '../../hooks/queries'
import { useDocumentMeta } from '../../hooks/useDocumentMeta'
import { cn, fmtDate } from '../../utils/format'
import type { AnnouncementKind } from '../../types'
import { EmptyState, ErrorState, PageHeader } from '../../components/common/UI'

const META: Record<AnnouncementKind, { label: string; icon: typeof Info; tone: string }> = {
  urgent: { label: 'Urgent', icon: AlertTriangle, tone: 'border-blood-500/70 bg-blood-900/40' },
  deadline: { label: 'Deadline', icon: Clock, tone: 'border-amber-500/40' },
  venue: { label: 'Venue change', icon: MapPin, tone: 'border-sky-500/40' },
  info: { label: 'Info', icon: Info, tone: '' },
}

export default function AnnouncementsPage() {
  useDocumentMeta('Announcements', 'Deadlines, venue changes, instructions and urgent updates for Cognitia.')
  const { data, isLoading, isError, refetch } = useAnnouncements()
  const [kind, setKind] = useState<'all' | AnnouncementKind>('all')
  const list = (data ?? [])
    .filter((a) => kind === 'all' || a.kind === kind)
    .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.date.localeCompare(a.date))

  return (
    <>
      <PageHeader crumbs={[{ label: 'Announcements' }]} eyebrow="Ravens from the Citadel" title="Announcements" intro="Deadlines, venue changes and urgent updates. Check back often." />
      <div className="container-x max-w-4xl py-10">
        <div className="mb-8 flex flex-wrap gap-2" role="group" aria-label="Filter announcements">
          {(['all', 'urgent', 'deadline', 'venue', 'info'] as const).map((k) => (
            <button key={k} onClick={() => setKind(k)} aria-pressed={kind === k} className={cn('rounded-full border px-4 py-1.5 text-sm font-semibold capitalize', kind === k ? 'border-gold-300 bg-blood-700 text-parchment-50' : 'border-blood-700/50 text-parchment-300 hover:border-gold-400')}>
              {k === 'all' ? 'All' : META[k].label}
            </button>
          ))}
        </div>
        {isError ? (
          <ErrorState onRetry={() => refetch()} />
        ) : isLoading ? (
          <div className="space-y-4">{[1, 2, 3].map((i) => <div key={i} className="skeleton h-32" />)}</div>
        ) : list.length === 0 ? (
          <EmptyState icon={BellOff} title="No announcements" body="Nothing here yet. Ravens will arrive as the fest approaches." />
        ) : (
          <ul className="space-y-4">
            {list.map((a) => {
              const m = META[a.kind]
              return (
                <li key={a.id}>
                  <article className={cn('panel p-6', m.tone)}>
                    <div className="flex flex-wrap items-center gap-3 text-sm">
                      <span className="chip bg-ink-900 text-gold-200 ring-gold-500/40"><m.icon className="size-3.5" aria-hidden /> {m.label}</span>
                      {a.pinned && <span className="chip bg-blood-800 text-parchment-50 ring-gold-400/40"><Pin className="size-3.5" aria-hidden /> Pinned</span>}
                      <time dateTime={a.date} className="text-parchment-400">{fmtDate(a.date)}</time>
                    </div>
                    <h2 className="mt-3 text-xl font-bold">{a.title}</h2>
                    <p className="mt-2 text-parchment-300">{a.body}</p>
                    {a.link && <Link to={a.link.to} className="mt-3 inline-block font-semibold text-gold-300 hover:text-gold-100">{a.link.label} →</Link>}
                  </article>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </>
  )
}
