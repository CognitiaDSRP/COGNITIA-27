import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { BedDouble, CheckCircle2 } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useFacilities, useMyStays } from '../../hooks/queries'
import { useDocumentMeta } from '../../hooks/useDocumentMeta'
import { ApiError, catalyst, type CFacility } from '../../services/catalyst'
import { rupees } from '../../utils/format'
import { ConfirmDialog, EmptyState, ErrorState, PageHeader, Spinner } from '../../components/common/UI'

/** Facilities from the backend: hostel stays, meal passes and the like. */
export default function StayPage() {
  useDocumentMeta('Stay & services', 'Hostel stays, meal passes and other services for Cognitia participants.')
  const { user } = useAuth()
  const { pathname } = useLocation()
  const toast = useToast()
  const qc = useQueryClient()
  const all = useFacilities()
  const mine = useMyStays()
  const [cancelling, setCancelling] = useState<{ facility: CFacility; recordId: number } | null>(null)

  const book = useMutation({
    mutationFn: (f: CFacility) => catalyst.facilities.avail(f.id),
    onSuccess: (_, f) => {
      qc.invalidateQueries({ queryKey: ['mine'] })
      toast({ kind: 'success', title: `${f.name} booked`, body: Number(f.charges) > 0 ? 'The team will tell you how and when to pay.' : undefined })
    },
    onError: (e) => toast({ kind: 'error', title: e instanceof ApiError && e.status === 409 ? 'You have already booked this.' : 'Could not book. Please try again.' }),
  })
  const cancel = useMutation({
    mutationFn: (id: number) => catalyst.facilities.cancel(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['mine'] })
      toast({ kind: 'info', title: 'Booking cancelled' })
      setCancelling(null)
    },
  })

  const bookedId = (f: CFacility) => mine.data?.find((x) => x.facility_id === f.id)?.id

  return (
    <>
      <PageHeader eyebrow="For those who travel far" title="Stay & Services" intro="Beds, meals and the rest of what you need to last three days in the realm." crumbs={[{ label: 'Stay & services' }]} />
      <div className="container-x py-12">
        {all.isError ? (
          <ErrorState onRetry={() => all.refetch()} />
        ) : all.isLoading ? (
          <div className="grid gap-5 md:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton h-64" />
            ))}
          </div>
        ) : !all.data?.length ? (
          <EmptyState icon={BedDouble} title="Nothing to book yet" body="Stays and passes will be listed here once the team opens them." />
        ) : (
          <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {all.data.map((f, i) => {
              const booked = bookedId(f)
              return (
                <li key={f.id} className="group relative flex flex-col overflow-hidden border border-blood-700/45 bg-ink-900/70 p-7 transition hover:border-blood-500/70">
                  <span className="pointer-events-none absolute -top-4 -right-1 font-display text-[6rem] leading-none text-transparent [-webkit-text-stroke:1px_rgb(255_255_255/.07)]" aria-hidden>
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <p className="chapter-label">
                    {f.duration_days} day{f.duration_days === 1 ? '' : 's'}
                  </p>
                  <h2 className="mt-3 text-2xl font-normal">{f.name}</h2>
                  {f.description && <p className="mt-3 text-parchment-300">{f.description}</p>}
                  <p className="mt-6 font-display text-3xl text-parchment-50">{rupees(f.charges)}</p>
                  <div className="mt-auto pt-6">
                    {!user ? (
                      <Link to={`/login?next=${encodeURIComponent(pathname)}`} className="btn-ornate w-full">
                        Sign in to book
                      </Link>
                    ) : booked ? (
                      <div className="flex items-center justify-between gap-3">
                        <span className="inline-flex items-center gap-2 font-display text-xs tracking-[0.2em] text-emerald-300 uppercase">
                          <CheckCircle2 className="size-4" aria-hidden /> Booked
                        </span>
                        <button onClick={() => setCancelling({ facility: f, recordId: booked })} className="text-sm text-parchment-400 hover:text-blood-300">
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button onClick={() => book.mutate(f)} disabled={book.isPending} className="btn-ornate is-solid w-full">
                        {book.isPending && book.variables?.id === f.id && <Spinner />} Book
                      </button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
        <p className="mt-8 text-sm text-parchment-500">Booking reserves your place. Payment for stays is arranged with the Cognitia team.</p>
      </div>
      <ConfirmDialog
        open={!!cancelling}
        title="Cancel this booking?"
        body={`Your ${cancelling?.facility.name ?? 'booking'} will be released.`}
        confirmLabel="Cancel booking"
        danger
        busy={cancel.isPending}
        onConfirm={() => cancelling && cancel.mutate(cancelling.recordId)}
        onCancel={() => setCancelling(null)}
      />
    </>
  )
}
