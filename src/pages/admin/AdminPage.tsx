import { useMemo, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Download, IndianRupee, ShieldCheck, Users, XCircle } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useEvents } from '../../hooks/queries'
import { useDocumentMeta } from '../../hooks/useDocumentMeta'
import { displayName, isAdmin } from '../../services/account'
import { ApiError, catalyst, type COrderStatus, type CTransaction, type CUser } from '../../services/catalyst'
import { cn, fmtDateTime, rupees } from '../../utils/format'
import { CountUp } from '../../components/common/Motion'
import { ConfirmDialog, EmptyState, ErrorState, PageHeader } from '../../components/common/UI'

type Tab = 'payments' | 'registrations' | 'people'

/** The backend ships a full organiser dashboard at /dashboard on the API host (attendance, on-spot registration, audit). */
const BACKEND_DASHBOARD = `${((import.meta.env.VITE_API_URL as string | undefined) || 'http://localhost:8000').replace(/\/$/, '')}/dashboard`

const STATUS_TONE: Record<string, string> = {
  pending: 'text-amber-300',
  awaiting_verification: 'text-amber-300',
  verified: 'text-emerald-300',
  rejected: 'text-blood-300',
}
const label = (s: string) => s.replace('_', ' ')

/** Organiser desk: only for accounts whose backend role is "admin". */
export default function AdminPage() {
  useDocumentMeta('Admin desk')
  const { user, loading } = useAuth()
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as Tab) ?? 'payments'
  const users = useQuery({ queryKey: ['admin', 'users'], queryFn: catalyst.admin.users, enabled: isAdmin(user) })
  const byId = useMemo(() => new Map((users.data ?? []).map((u) => [u.id, u])), [users.data])

  if (loading) return <div className="container-x pt-36"><div className="skeleton h-40" /></div>
  if (!user) return <Navigate to="/login?next=/admin" replace />
  if (!isAdmin(user)) return <Navigate to="/unauthorized" replace state={{ from: '/admin' }} />

  const tabs: { id: Tab; label: string; icon: typeof Users }[] = [
    { id: 'payments', label: 'Payments', icon: IndianRupee },
    { id: 'registrations', label: 'Registrations', icon: ShieldCheck },
    { id: 'people', label: 'People', icon: Users },
  ]

  return (
    <>
      <PageHeader eyebrow="Organisers only" title="Admin desk" intro={`Signed in as ${displayName(user)} (organiser).`} crumbs={[{ label: 'Admin' }]}>
        <a href={BACKEND_DASHBOARD} target="_blank" rel="noreferrer" className="btn btn-ghost">
          Event-day dashboard (attendance, on-spot registration, audit log)
        </a>
      </PageHeader>
      <div className="container-x py-10">
        <div role="tablist" aria-label="Admin sections" className="-mx-4 flex gap-1 overflow-x-auto border-b border-blood-700/45 px-4 sm:mx-0 sm:px-0">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setParams(t.id === 'payments' ? {} : { tab: t.id }, { replace: true })}
              className={cn('-mb-px inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 font-display text-[0.72rem] tracking-[0.2em] uppercase transition', tab === t.id ? 'border-blood-500 text-parchment-50' : 'border-transparent text-parchment-400 hover:text-parchment-100')}
            >
              <t.icon className="size-4" aria-hidden /> {t.label}
            </button>
          ))}
        </div>
        <div className="mt-8" role="tabpanel">
          {tab === 'payments' && <Payments byId={byId} />}
          {tab === 'registrations' && <Registrations byId={byId} />}
          {tab === 'people' && <People me={user} />}
        </div>
      </div>
    </>
  )
}

function who(byId: Map<string, CUser>, id: string) {
  const u = byId.get(id)
  return u ? { name: displayName(u), email: u.email, phone: u.phone_number ?? '' } : { name: id.slice(0, 8), email: '', phone: '' }
}

function Payments({ byId }: { byId: Map<string, CUser> }) {
  const [status, setStatus] = useState<COrderStatus | 'all'>('awaiting_verification')
  const q = useQuery({ queryKey: ['admin', 'tx', status], queryFn: () => catalyst.admin.transactions(status === 'all' ? undefined : status) })
  const all = useQuery({ queryKey: ['admin', 'tx', 'all'], queryFn: () => catalyst.admin.transactions() })
  const qc = useQueryClient()
  const toast = useToast()
  const [review, setReview] = useState<{ t: CTransaction; to: 'verified' | 'rejected' } | null>(null)
  const [reason, setReason] = useState('')
  const act = useMutation({
    mutationFn: ({ t, to }: { t: CTransaction; to: 'verified' | 'rejected' }) => catalyst.admin.setPaymentStatus(t.transaction_id, to, reason.trim() || undefined),
    onSuccess: (_, v) => {
      qc.invalidateQueries({ queryKey: ['admin'] })
      toast({ kind: 'success', title: v.to === 'verified' ? 'Payment verified, registrations confirmed' : 'Payment rejected' })
      setReview(null)
    },
    onError: (e) => {
      toast({ kind: 'error', title: e instanceof ApiError ? e.message : 'Could not update the payment.' })
      setReview(null)
    },
  })
  const counts = (all.data ?? []).reduce<Record<string, number>>((m, t) => ((m[t.order_status] = (m[t.order_status] ?? 0) + 1), m), {})
  const collected = (all.data ?? []).filter((t) => t.order_status === 'verified').reduce((s, t) => s + Number(t.amount), 0)

  return (
    <>
      <dl className="mb-8 grid grid-cols-2 gap-px border border-blood-700/45 bg-gold-400/20 md:grid-cols-4">
        {[
          ['To verify', (counts.awaiting_verification ?? 0) + (counts.pending ?? 0), ''],
          ['Verified', counts.verified ?? 0, ''],
          ['Rejected', counts.rejected ?? 0, ''],
          ['Collected (₹)', Math.round(collected), ''],
        ].map(([l, n]) => (
          <div key={l as string} className="bg-ink-950 px-6 py-5">
            <dd className="font-display text-4xl text-parchment-50">
              <CountUp to={n as number} />
            </dd>
            <dt className="mt-1 font-display text-[0.62rem] tracking-[0.3em] text-gold-400 uppercase">{l}</dt>
          </div>
        ))}
      </dl>
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter payments">
        {(['awaiting_verification', 'verified', 'rejected', 'all'] as const).map((s) => (
          <button key={s} onClick={() => setStatus(s)} aria-pressed={status === s} className={cn('border px-3 py-1.5 font-display text-[0.65rem] tracking-[0.2em] uppercase', status === s ? 'border-gold-400 bg-gold-400 text-[#2a1606]' : 'border-blood-700/55 text-parchment-300')}>
            {s === 'all' ? 'All' : label(s)}
          </button>
        ))}
      </div>
      {q.isError ? (
        <ErrorState onRetry={() => q.refetch()} />
      ) : q.isLoading ? (
        <div className="skeleton h-48" />
      ) : !q.data?.length ? (
        <EmptyState icon={CheckCircle2} title="Nothing here" body="No payments with this status." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="font-display text-[0.62rem] tracking-[0.25em] text-parchment-400 uppercase">
              <tr className="border-b border-blood-700/45">
                <th className="py-3 pr-4 font-normal">Submitted</th>
                <th className="py-3 pr-4 font-normal">Participant</th>
                <th className="py-3 pr-4 font-normal">UTR</th>
                <th className="py-3 pr-4 font-normal">Proof</th>
                <th className="py-3 pr-4 text-right font-normal">Amount</th>
                <th className="py-3 pr-4 font-normal">Status</th>
                <th className="py-3 font-normal" />
              </tr>
            </thead>
            <tbody>
              {q.data.map((t) => {
                const p = who(byId, t.user_id)
                const open = t.order_status === 'awaiting_verification' || t.order_status === 'pending'
                return (
                  <tr key={t.transaction_id} className="border-b border-parchment-50/5 align-top">
                    <td className="py-3 pr-4 text-parchment-300">{fmtDateTime(t.timestamp)}</td>
                    <td className="py-3 pr-4">
                      <p className="text-parchment-50">{p.name}</p>
                      <p className="text-xs text-parchment-400">{p.email}</p>
                    </td>
                    <td className="py-3 pr-4 font-mono text-parchment-100">{t.utr ?? '—'}</td>
                    <td className="py-3 pr-4">
                      {t.payment_image_url ? (
                        <a href={t.payment_image_url} target="_blank" rel="noreferrer" className="text-parchment-200 underline underline-offset-4 hover:text-parchment-50">
                          Open
                        </a>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-3 pr-4 text-right text-parchment-50">{rupees(t.amount)}</td>
                    <td className={cn('py-3 pr-4 capitalize', STATUS_TONE[t.order_status])}>
                      {label(t.order_status)}
                      {t.review_reason && <p className="mt-0.5 max-w-48 text-xs normal-case text-parchment-400">{t.review_reason}</p>}
                    </td>
                    <td className="py-3 text-right whitespace-nowrap">
                      {open && (
                        <span className="inline-flex gap-2">
                          <button onClick={() => {
                            setReason('')
                            setReview({ t, to: 'verified' })
                          }} className="inline-flex items-center gap-1 border border-emerald-400/40 px-2.5 py-1 text-xs text-emerald-300 hover:bg-emerald-900/30">
                            <CheckCircle2 className="size-3.5" aria-hidden /> Verify
                          </button>
                          <button onClick={() => {
                            setReason('')
                            setReview({ t, to: 'rejected' })
                          }} className="inline-flex items-center gap-1 border border-blood-400/40 px-2.5 py-1 text-xs text-blood-300 hover:bg-blood-900/30">
                            <XCircle className="size-3.5" aria-hidden /> Reject
                          </button>
                        </span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      <ConfirmDialog
        open={!!review}
        title={review?.to === 'verified' ? 'Verify this payment?' : 'Reject this payment?'}
        body={
          review && (
            <>
              {rupees(review.t.amount)} from {who(byId, review.t.user_id).name}, UTR <span className="font-mono">{review.t.utr}</span>.{' '}
              {review.to === 'verified' ? 'Their registrations for this order become confirmed.' : 'Their registrations for this order are marked rejected.'} Check the UTR against the bank statement first.
              <label htmlFor="review-reason" className="label mt-4">
                {review.to === 'rejected' ? 'Reason (required, the participant sees it)' : 'Note (optional)'}
              </label>
              <textarea id="review-reason" rows={3} className="field" maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={review.to === 'rejected' ? 'e.g. UTR not found in the statement' : ''} />
            </>
          )
        }
        confirmLabel={review?.to === 'verified' ? 'Verify' : 'Reject'}
        danger={review?.to === 'rejected'}
        busy={act.isPending}
        onConfirm={() => {
          if (!review) return
          if (review.to === 'rejected' && reason.trim().length < 3) {
            toast({ kind: 'error', title: 'Add a reason before rejecting.' })
            return
          }
          act.mutate(review)
        }}
        onCancel={() => setReview(null)}
      />
    </>
  )
}

function Registrations({ byId }: { byId: Map<string, CUser> }) {
  const events = useEvents()
  const [eventId, setEventId] = useState<number | 0>(0)
  const q = useQuery({ queryKey: ['admin', 'regs', eventId], queryFn: () => catalyst.admin.registrations(eventId || undefined) })
  const evName = (id: number) => events.data?.find((e) => e.event_id === id)?.name ?? `Event ${id}`

  const exportCsv = () => {
    const rows = [['Registration', 'Event', 'Name', 'Email', 'Phone', 'College', 'Status']]
    for (const r of q.data ?? []) {
      const u = byId.get(r.user_id)
      rows.push([String(r.registration_id), evName(r.event_id), u ? displayName(u) : r.user_id, u?.email ?? '', u?.phone_number ?? '', u?.school_name ?? '', r.status])
    }
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = `cognitia-registrations${eventId ? `-${evName(eventId).replace(/\W+/g, '-').toLowerCase()}` : ''}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <select aria-label="Event" className="field w-auto" value={eventId} onChange={(e) => setEventId(Number(e.target.value))}>
          <option value={0}>All events</option>
          {events.data?.map((e) => (
            <option key={e.event_id} value={e.event_id}>
              {e.name}
            </option>
          ))}
        </select>
        <span className="text-sm text-parchment-400">{q.data ? `${q.data.length} registrations` : ''}</span>
        <button onClick={exportCsv} disabled={!q.data?.length} className="btn btn-ghost ml-auto">
          <Download className="size-4" aria-hidden /> Export CSV
        </button>
      </div>
      {q.isError ? (
        <ErrorState onRetry={() => q.refetch()} />
      ) : q.isLoading ? (
        <div className="skeleton h-48" />
      ) : !q.data?.length ? (
        <EmptyState icon={ShieldCheck} title="No registrations yet" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="font-display text-[0.62rem] tracking-[0.25em] text-parchment-400 uppercase">
              <tr className="border-b border-blood-700/45">
                <th className="py-3 pr-4 font-normal">#</th>
                <th className="py-3 pr-4 font-normal">Event</th>
                <th className="py-3 pr-4 font-normal">Participant</th>
                <th className="py-3 pr-4 font-normal">College</th>
                <th className="py-3 font-normal">Status</th>
              </tr>
            </thead>
            <tbody>
              {q.data.map((r) => {
                const u = byId.get(r.user_id)
                return (
                  <tr key={r.registration_id} className="border-b border-parchment-50/5">
                    <td className="py-3 pr-4 text-parchment-500">{r.registration_id}</td>
                    <td className="py-3 pr-4 text-parchment-100">{evName(r.event_id)}</td>
                    <td className="py-3 pr-4">
                      <p className="text-parchment-50">{u ? displayName(u) : r.user_id.slice(0, 8)}</p>
                      <p className="text-xs text-parchment-400">{u?.email}</p>
                    </td>
                    <td className="py-3 pr-4 text-parchment-300">{u?.school_name ?? '—'}</td>
                    <td className={cn('py-3 capitalize', STATUS_TONE[r.status])}>{label(r.status)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

function People({ me }: { me: CUser }) {
  const q = useQuery({ queryKey: ['admin', 'users'], queryFn: catalyst.admin.users })
  const qc = useQueryClient()
  const toast = useToast()
  const [find, setFind] = useState('')
  const [change, setChange] = useState<{ u: CUser; role: 'user' | 'admin' } | null>(null)
  const act = useMutation({
    mutationFn: ({ u, role }: { u: CUser; role: 'user' | 'admin' }) => catalyst.admin.setRole(u.id, role),
    onSuccess: (_, v) => {
      qc.invalidateQueries({ queryKey: ['admin', 'users'] })
      toast({ kind: 'success', title: `${displayName(v.u)} is now ${v.role === 'admin' ? 'an organiser' : 'a participant'}` })
      setChange(null)
    },
    onError: (e) => {
      toast({ kind: 'error', title: e instanceof ApiError ? e.message : 'Could not change the role.' })
      setChange(null)
    },
  })
  const list = (q.data ?? []).filter((u) => !find || `${displayName(u)} ${u.email} ${u.school_name ?? ''}`.toLowerCase().includes(find.toLowerCase()))

  if (q.isError) return <ErrorState onRetry={() => q.refetch()} />
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <input aria-label="Search people" className="field max-w-sm" placeholder="Search name, email or college" value={find} onChange={(e) => setFind(e.target.value)} />
        <span className="text-sm text-parchment-400">
          {q.data?.length ?? 0} accounts · {q.data?.filter((u) => u.role === 'admin').length ?? 0} organisers
        </span>
      </div>
      {q.isLoading ? (
        <div className="skeleton h-48" />
      ) : (
        <ul className="divide-y divide-blood-700/30 border-y border-blood-700/45">
          {list.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="text-parchment-50">
                  {displayName(u)} {u.id === me.id && <span className="text-parchment-500">(you)</span>}
                </p>
                <p className="text-xs text-parchment-400">
                  {u.email} {u.phone_number && `· ${u.phone_number}`} {u.school_name && `· ${u.school_name}`}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className={cn('font-display text-[0.62rem] tracking-[0.25em] uppercase', u.role === 'admin' ? 'text-blood-300' : 'text-parchment-400')}>{u.role === 'admin' ? 'Organiser' : 'Participant'}</span>
                {u.id !== me.id && (
                  <button onClick={() => setChange({ u, role: u.role === 'admin' ? 'user' : 'admin' })} className="border border-blood-700/55 px-2.5 py-1 text-xs text-parchment-300 hover:border-blood-400 hover:text-parchment-50">
                    {u.role === 'admin' ? 'Make participant' : 'Make organiser'}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={!!change}
        title={change?.role === 'admin' ? 'Make this person an organiser?' : 'Remove organiser access?'}
        body={change && (change.role === 'admin' ? `${displayName(change.u)} will be able to verify payments, see every registration and change roles.` : `${displayName(change.u)} will go back to being a participant.`)}
        confirmLabel="Confirm"
        danger={change?.role === 'admin'}
        busy={act.isPending}
        onConfirm={() => change && act.mutate(change)}
        onCancel={() => setChange(null)}
      />
      <p className="mt-6 text-sm text-parchment-500">
        Need to add events? Use the backend's admin API (<code>/docs</code>) for now. <Link to="/events" className="underline underline-offset-4">See the live list</Link>.
      </p>
    </>
  )
}
