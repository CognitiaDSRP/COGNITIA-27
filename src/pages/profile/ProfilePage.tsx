import { useEffect, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { BedDouble, IndianRupee, MapPin, Pencil, Shield, Swords } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useFacilities, useMyEntries, useMyPayments, useMyStays } from '../../hooks/queries'
import { useDocumentMeta } from '../../hooks/useDocumentMeta'
import { displayName, fee, isAdmin, isProfileComplete, REG_STATUS, schoolShort, yearLabel, withdraw, type MyEntry } from '../../services/account'
import { ApiError, type COrderStatus } from '../../services/catalyst'
import { cn, fmtDateTime, rupees } from '../../utils/format'
import { CompleteProfile } from '../../components/common/CompleteProfile'
import { ConfirmDialog, EmptyState, ErrorState, Modal, PageHeader } from '../../components/common/UI'
import { ManageTeam } from '../../components/events/ManageTeam'
import { Dashboard, Panel, ProfileShell, type ProfileTab } from '../../components/dashboard/Dashboard'

type Tab = ProfileTab

const ORDER_STATUS: Record<COrderStatus, { label: string; tone: string }> = {
  pending: { label: 'Pending', tone: 'text-amber-300' },
  awaiting_verification: { label: 'Being verified', tone: 'text-amber-300' },
  verified: { label: 'Verified', tone: 'text-emerald-300' },
  rejected: { label: 'Rejected', tone: 'text-blood-300' },
}

function Chip({ label, tone }: { label: string; tone: string }) {
  return <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-display text-[0.62rem] tracking-[0.18em] uppercase ring-1', tone)}>{label}</span>
}

export default function ProfilePage() {
  useDocumentMeta('My profile')
  const { user, loading } = useAuth()
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as Tab) ?? 'dashboard'

  if (loading) {
    return (
      <div className="container-x pt-36">
        <div className="skeleton h-40" />
      </div>
    )
  }

  if (!user) {
    return (
      <>
        <PageHeader crumbs={[{ label: 'Profile' }]} title="Your profile" />
        <div className="container-x py-16">
          <EmptyState
            icon={Shield}
            title="Sign in to see your profile"
            body="Your events, teams, stays and payments live here."
            action={
              <Link to="/login?next=/profile" className="btn-ornate is-solid">
                Sign in with Google
              </Link>
            }
          />
        </div>
      </>
    )
  }

  // participants finish onboarding before anything else
  if (!isAdmin(user) && !isProfileComplete(user)) return <Navigate to="/join?next=%2Fprofile" replace />

  const titles: Record<Tab, [string, string]> = {
    dashboard: ['Overview', ''],
    events: ['My events', 'Your timeline, in the order the events happen.'],
    payments: ['Payments', 'Each payment is checked against its UTR and screenshot.'],
    stays: ['Stays & passes', 'Hostel stays and meal passes you have booked.'],
    account: ['Account', 'The details organisers use to reach you.'],
  }
  const [heading, sub] = titles[tab] ?? titles.dashboard

  return (
    <ProfileShell tab={tab} onTab={(t) => setParams(t === 'dashboard' ? {} : { tab: t }, { replace: true })} title={heading}>
      {tab === 'dashboard' ? (
        <Dashboard />
      ) : (
        <Panel className="px-5 py-5 sm:px-7">
          <p className="font-display text-[0.6rem] tracking-[0.3em] text-gold-400 uppercase">Your profile</p>
          <h2 className="mt-1 font-serif text-[1.9rem] leading-tight text-parchment-50">{heading}</h2>
          {sub && <p className="mt-1 mb-6 text-sm text-parchment-400">{sub}</p>}
          {tab === 'events' && <EventsTab />}
          {tab === 'stays' && <StaysTab />}
          {tab === 'payments' && <PaymentsTab />}
          {tab === 'account' && <AccountTab />}
        </Panel>
      )}
    </ProfileShell>
  )
}

function EventsTab() {
  const { user } = useAuth()
  const [params] = useSearchParams()
  const highlight = Number(params.get('event')) || null
  useEffect(() => {
    if (highlight) setTimeout(() => document.getElementById(`event-${highlight}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 400)
  }, [highlight])
  const { data, isLoading, isError, refetch } = useMyEntries()
  const qc = useQueryClient()
  const toast = useToast()
  const [leaving, setLeaving] = useState<MyEntry | null>(null)
  const refresh = () => qc.invalidateQueries({ queryKey: ['mine'] })
  const fail = (e: unknown) => toast({ kind: 'error', title: e instanceof ApiError ? e.message : 'Something went wrong.' })

  const leave = useMutation({
    mutationFn: (e: MyEntry) => withdraw(e, user!, true),
    onSuccess: (_, e) => {
      refresh()
      toast({ kind: 'info', title: `Withdrawn from ${e.event.name}` })
      setLeaving(null)
    },
    onError: (e) => {
      fail(e)
      setLeaving(null)
    },
  })

  if (isError) return <ErrorState onRetry={() => refetch()} />
  if (isLoading)
    return (
      <div className="grid gap-4 md:grid-cols-2">
        <div className="skeleton h-48" />
        <div className="skeleton h-48" />
      </div>
    )
  if (!data?.length)
    return (
      <EmptyState
        icon={Swords}
        title="No events yet"
        body="Pick an event and register. For team events, create a team or join one with a code."
        action={
          <Link to="/events" className="btn-ornate is-solid">
            Browse events
          </Link>
        }
      />
    )

  return (
    <>
      <ol className="relative border-l border-gold-400/35">
        {data.map((entry) => {
          const e = entry.event
          const st = REG_STATUS[entry.registration.registration_status]
          const hot = highlight === e.event_id
          return (
            <li key={e.event_id} id={`event-${e.event_id}`} className="relative scroll-mt-28 pb-8 pl-7 sm:pl-10">
              <span className="absolute top-2 -left-[5px] size-2.5 rotate-45 bg-gold-400 shadow-[0_0_12px_rgb(224_178_92/.8)]" aria-hidden />
              <p className="font-display text-xs tracking-[0.25em] text-parchment-400 uppercase">{e.start_time ? fmtDateTime(e.start_time) : 'Date to be announced'}</p>
              <div className={cn('mt-2 flex flex-col border bg-ink-900/70 p-6', hot ? 'border-gold-400/70' : 'border-gold-400/25')}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="chapter-label">{e.category}</p>
                    <Link to={`/events?e=${e.event_id}`} className="mt-2 block font-display text-2xl text-parchment-50 hover:text-blood-300">
                      {e.name}
                    </Link>
                  </div>
                  <Chip label={st.label} tone={st.tone} />
                </div>
                <p className="mt-3 flex items-center gap-2 text-sm text-parchment-300">
                  <MapPin className="size-4 text-parchment-500" aria-hidden /> {e.venue}
                </p>
                {entry.team && <ManageTeam entry={entry} me={user!} highlight={hot} />}
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  {e.whatsapp_group_link && entry.registration.registration_status === 'verified' && (
                    <a href={e.whatsapp_group_link} target="_blank" rel="noreferrer" className="btn btn-ghost text-xs">
                      WhatsApp group
                    </a>
                  )}
                  <button onClick={() => setLeaving(entry)} className="btn text-xs text-parchment-400 hover:text-blood-300">
                    Withdraw
                  </button>
                </div>
              </div>
            </li>
          )
        })}
      </ol>
      <ConfirmDialog
        open={!!leaving}
        title="Withdraw from this event?"
        body={
          leaving?.team && leaving.isLeader && leaving.team.members_count > 1
            ? `You lead your team. Withdrawing disbands it for all ${leaving.team.members_count} members. To keep it going, make someone else leader first.`
            : `You will be removed from ${leaving?.event.name}.${fee(leaving?.event ?? { fees: '0' }) > 0 ? ' Fees are not refunded automatically; contact the team.' : ''}`
        }
        confirmLabel="Withdraw"
        danger
        busy={leave.isPending}
        onConfirm={() => leaving && leave.mutate(leaving)}
        onCancel={() => setLeaving(null)}
      />
    </>
  )
}

function StaysTab() {
  const { data, isLoading, isError, refetch } = useMyStays()
  const facilities = useFacilities()
  if (isError) return <ErrorState onRetry={() => refetch()} />
  if (isLoading || facilities.isLoading) return <div className="skeleton h-40" />
  const mine = (data ?? []).map((r) => facilities.data?.find((f) => f.id === r.facility_id)).filter((f) => !!f)
  if (!mine.length)
    return (
      <EmptyState
        icon={BedDouble}
        title="No stays or passes booked"
        body="Coming from outside campus? Book a hostel stay or a meal pass."
        action={
          <Link to="/stay" className="btn-ornate is-solid">
            See stays & services
          </Link>
        }
      />
    )
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {mine.map((f) => (
        <li key={f!.id} className="border border-gold-400/25 bg-ink-900/70 p-6">
          <p className="font-display text-xl text-parchment-50">{f!.name}</p>
          <p className="mt-1 text-sm text-parchment-300">
            {f!.duration_days} day{f!.duration_days === 1 ? '' : 's'} · {rupees(f!.charges)}
          </p>
          <Link to="/stay" className="mt-4 inline-block text-sm text-parchment-400 underline-offset-4 hover:text-parchment-100 hover:underline">
            Manage
          </Link>
        </li>
      ))}
    </ul>
  )
}

function PaymentsTab() {
  const { data: pays, isLoading, isError, refetch } = useMyPayments()
  if (isError) return <ErrorState onRetry={() => refetch()} />
  if (isLoading) return <div className="skeleton h-40" />
  if (!pays?.length) return <EmptyState icon={IndianRupee} title="No payments yet" body="Paid events ask for your UPI payment proof when you register. Free events need none." />
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="font-display text-[0.65rem] tracking-[0.25em] text-parchment-400 uppercase">
          <tr className="border-b border-gold-400/25">
            <th className="py-3 pr-4 font-normal">Submitted</th>
            <th className="py-3 pr-4 font-normal">UTR</th>
            <th className="py-3 pr-4 font-normal">Status</th>
            <th className="py-3 pr-4 font-normal">Proof</th>
            <th className="py-3 text-right font-normal">Amount</th>
          </tr>
        </thead>
        <tbody>
          {pays.map((t) => {
            const s = ORDER_STATUS[t.order_status] ?? { label: t.order_status, tone: 'text-parchment-300' }
            return (
              <tr key={t.transaction_id} className="border-b border-parchment-50/5">
                <td className="py-3 pr-4 text-parchment-200">{fmtDateTime(t.timestamp)}</td>
                <td className="py-3 pr-4 font-mono text-parchment-100">{t.utr ?? '—'}</td>
                <td className={cn('py-3 pr-4', s.tone)}>{s.label}</td>
                <td className="py-3 pr-4">
                  {t.payment_image_url ? (
                    <a href={t.payment_image_url} target="_blank" rel="noreferrer" className="text-parchment-300 underline underline-offset-4 hover:text-parchment-50">
                      Screenshot
                    </a>
                  ) : (
                    '—'
                  )}
                </td>
                <td className="py-3 text-right text-parchment-50">{rupees(t.amount)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="mt-4 text-sm text-parchment-500">Payments are checked against your UTR. A rejected payment can be raised with the team from the Contact page.</p>
    </div>
  )
}

function AccountTab() {
  const { user } = useAuth()
  const toast = useToast()
  const [editing, setEditing] = useState(false)
  const rows = [
    ['Name', displayName(user!)],
    ['Email', user!.email],
    ['University ID', user!.university_id ?? 'Not added'],
    ['School', user!.school_name ? `CSE · ${schoolShort(user!.school_name)}` : 'Not added'],
    ['Year of study', user!.year_of_study ? yearLabel(user!.year_of_study) : 'Not added'],
    ['Phone', user!.phone_number ?? 'Not added'],
  ]
  return (
    <div className="max-w-2xl">
      <dl className="divide-y divide-gold-400/15 border-y border-gold-400/25">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-6 py-4">
            <dt className="text-parchment-400">{k}</dt>
            <dd className="text-right text-parchment-50">{v}</dd>
          </div>
        ))}
      </dl>
      <button onClick={() => setEditing(true)} className="btn btn-ghost mt-6">
        <Pencil className="size-4" aria-hidden /> Edit details
      </button>
      <p className="mt-4 text-sm text-parchment-500">Your email is locked to your Google account.</p>
      <Modal open={editing} onClose={() => setEditing(false)} title="Edit details">
        <CompleteProfile
          submitLabel="Save"
          onDone={() => {
            setEditing(false)
            toast({ kind: 'success', title: 'Details saved' })
          }}
        />
      </Modal>
    </div>
  )
}
