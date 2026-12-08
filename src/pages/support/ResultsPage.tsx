import { Trophy } from 'lucide-react'
import { HOUSES } from '../../data/realm'
import { useLeaderboard } from '../../hooks/queries'
import { useDocumentMeta } from '../../hooks/useDocumentMeta'
import { Banner } from '../../components/common/Ornaments'
import { EmptyState, ErrorState, PageHeader, SectionHeading } from '../../components/common/UI'

export default function ResultsPage() {
  useDocumentMeta('Results', 'Cognitia winners, rankings and the house leaderboard.')
  const { data, isLoading, isError, refetch } = useLeaderboard()
  const houses = (data?.houses ?? []).map((p) => ({ ...p, house: HOUSES.find((h) => h.id === p.house)! })).sort((a, b) => b.points - a.points)
  const max = Math.max(1, ...houses.map((h) => h.points))

  return (
    <>
      <PageHeader crumbs={[{ label: 'Results' }]} eyebrow="The race for the throne" title="Results & Leaderboard" intro="House standings and event winners. Results are published as each event concludes." />
      <div className="container-x py-12">
        {isError ? (
          <ErrorState onRetry={() => refetch()} />
        ) : isLoading ? (
          <div className="skeleton h-80" />
        ) : (
          <>
            <SectionHeading eyebrow="House standings" title="Which house will rule?" />
            <ol className="mx-auto max-w-3xl space-y-3">
              {houses.map((h, i) => (
                <li key={h.house.id} className="panel flex items-center gap-4 p-4">
                  <span className="w-6 text-center font-display text-lg font-bold text-gold-300">{i + 1}</span>
                  <Banner colors={h.house.colors} className="h-12 w-6 shrink-0" />
                  <div className="flex-1">
                    <p className="font-semibold text-parchment-50">House {h.house.name}</p>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-ink-600">
                      <div className="h-full rounded-full" style={{ width: `${(h.points / max) * 100}%`, background: h.house.colors[0] }} />
                    </div>
                  </div>
                  <span className="w-16 text-right font-display font-bold text-parchment-50 tabular-nums">{h.points} pts</span>
                </li>
              ))}
            </ol>
            <div className="mt-16">
              {data?.entries.length ? (
                <table className="w-full text-left">
                  <caption className="sr-only">Event winners</caption>
                  <thead><tr className="text-sm text-parchment-400"><th className="p-3">Rank</th><th className="p-3">Name</th><th className="p-3">Institution</th><th className="p-3 text-right">Score</th></tr></thead>
                  <tbody>
                    {data.entries.map((e) => (
                      <tr key={`${e.event}-${e.rank}`} className="border-t border-blood-700/30"><td className="p-3">{e.rank}</td><td className="p-3">{e.name}</td><td className="p-3">{e.institution}</td><td className="p-3 text-right">{e.score}</td></tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <EmptyState icon={Trophy} title="Results are not out yet" body="Winners will be announced here as events conclude during the fest." />
              )}
            </div>
          </>
        )}
      </div>
    </>
  )
}
