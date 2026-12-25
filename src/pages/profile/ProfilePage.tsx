import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CalendarDays, MapPin, MessageCircle, Shield } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useMyEntries } from '../../hooks/queries'
import { useDocumentMeta } from '../../hooks/useDocumentMeta'
import { fee, isAdmin, isDefaultTeamName, isProfileComplete, REG_STATUS, withdraw, type MyEntry } from '../../services/account'
import { ApiError } from '../../services/catalyst'
import { cn, fmtDateTime } from '../../utils/format'
import { CompleteProfile } from '../../components/common/CompleteProfile'
import { ConfirmDialog, EmptyState, ErrorState, Modal, PageHeader } from '../../components/common/UI'
import { ManageTeam } from '../../components/events/ManageTeam'
import { InfoTiles, Journey, Maple, PassHeader, PaymentsCard, StaysStrip, TeamsCard, UnpaidOrders } from '../../components/dashboard/Dashboard'

/*
 * The profile, in the form of Pratik's reference:
 *   left:  "Your Cognitia Journey", a road with a banner for every event you registered for
 *   right: the pass header, three info tiles, then Teams and Payments done, and a slim stays strip
 * Tapping a stop on the road opens that event's team, links and withdraw in a dialog.
 * Older links with ?tab= still land in the right place; ?event= opens that event.
 */

const SECTION: Record<string, string> = { events: 'events', payments: 'payments', stays: 'stays', teams: 'teams' }

export default function ProfilePage() {
  useDocumentMeta('My profile')
  const { user, loading } = useAuth()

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
        <PageHeader eyebrow="Cognitia ’27 pass" title="Your profile" />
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
  return <Profile />
}

function Profile() {
  const { user, signOut } = useAuth()
  const nav = useNavigate()
  const [params] = useSearchParams()
  const toast = useToast()
  const qc = useQueryClient()
  const { data: entries, isLoading, isError, refetch } = useMyEntries()
  const list = entries ?? []
  const tab = params.get('tab')
  const highlight = Number(params.get('event')) || null
  const justRegistered = params.get('new') === '1'

  const [editing, setEditing] = useState(false)
  const [managing, setManaging] = useState<number | null>(null)
  const [leaving, setLeaving] = useState<MyEntry | null>(null)

  // ?tab=… scrolls to that section (account opens the edit form); ?event=… opens that event's Manage
  useEffect(() => {
    if (tab === 'account') setEditing(true)
    const id = tab && SECTION[tab]
    if (id && !highlight) setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300)
  }, [tab, highlight])
  const handled = useRef<number | null>(null)
  useEffect(() => {
    if (!highlight || handled.current === highlight || !list.some((e) => e.event.event_id === highlight)) return
    handled.current = highlight
    setTimeout(() => document.getElementById(`event-card-${highlight}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300)
    if (list.find((e) => e.event.event_id === highlight)?.team || justRegistered) setManaging(highlight)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [highlight, entries])

  const leave = useMutation({
    mutationFn: (e: MyEntry) => withdraw(e, user!, true),
    onSuccess: (_, e) => {
      qc.invalidateQueries({ queryKey: ['mine'] })
      toast({ kind: 'info', title: `Withdrawn from ${e.event.name}` })
      setLeaving(null)
    },
    onError: (e) => {
      toast({ kind: 'error', title: e instanceof ApiError ? e.message : 'Something went wrong.' })
      setLeaving(null)
    },
  })

  const open = list.find((e) => e.event.event_id === managing) ?? null

  return (
    <div className="relative isolate overflow-hidden bg-[radial-gradient(ellipse_70%_50%_at_15%_20%,rgb(130_10_22/.22),transparent_70%),radial-gradient(ellipse_60%_45%_at_85%_90%,rgb(85_6_15/.3),transparent_70%)]">
      {/* red maple leaves in two corners, faint ridges behind the road */}
      <Maple className="absolute -top-2 -left-4 -z-10 w-40 opacity-80 sm:w-60 md:top-14" />
      <Maple flip className="absolute -right-6 -bottom-4 -z-10 w-44 opacity-70 sm:w-64" />
      <svg className="pointer-events-none absolute inset-x-0 bottom-0 -z-20 h-[22rem] w-full opacity-30 [mask-image:linear-gradient(to_bottom,transparent,black_40%)]" viewBox="0 0 1200 300" preserveAspectRatio="none" aria-hidden>
        <path d="M0 170 L80 110 L140 140 L230 60 L320 130 L390 95 L470 150 L560 90 L650 150 L740 105 L830 160 L930 100 L1020 150 L1110 115 L1200 150 V300 H0Z" fill="#2a1512" />
        <path d="M0 230 L110 175 L200 215 L300 160 L390 210 L480 180 L580 230 L690 185 L790 225 L900 180 L1000 220 L1100 190 L1200 215 V300 H0Z" fill="#1c0e0c" />
      </svg>

      <div className="container-x grid grid-cols-[minmax(0,1fr)] items-start gap-x-10 gap-y-6 pt-[5.25rem] pb-16 md:pt-28 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:grid-rows-[auto_1fr]">
        {/* who you are */}
        <div className="grid gap-3 lg:col-start-2 lg:row-start-1">
          <PassHeader
            onEdit={() => setEditing(true)}
            onSignOut={() => {
              signOut()
              nav('/')
            }}
          />
          <InfoTiles />
          {!isError && <UnpaidOrders entries={list} loading={isLoading} />}
        </div>

        {/* your journey: every event on the road */}
        <section id="events" aria-label="Your events" className="min-w-0 scroll-mt-28 max-lg:mt-4 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          {isError ? <ErrorState onRetry={() => refetch()} /> : <Journey entries={list} loading={isLoading} hot={highlight} onOpen={setManaging} />}
        </section>

        {/* teams, payments, stays */}
        <div className="grid gap-3 lg:col-start-2 lg:row-start-2">
          <div className="grid gap-3 sm:grid-cols-2">
            <TeamsCard entries={list} onManage={setManaging} />
            <PaymentsCard entries={list} />
          </div>
          <StaysStrip />
        </div>
      </div>

      {/* one event: its team, links and withdraw */}
      <Modal open={!!open} onClose={() => setManaging(null)} title={open?.event.name ?? 'Manage'} wide>
        {open && (
          <div id={`event-${open.event.event_id}`}>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-parchment-300">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="size-3.5 text-blood-400" aria-hidden />
                {open.event.start_time ? fmtDateTime(open.event.start_time) : 'Date to be announced'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-3.5 text-blood-400" aria-hidden /> {open.event.venue}
              </span>
              <span className={cn('rounded-full px-2.5 py-0.5 font-display text-[0.56rem] tracking-[0.16em] uppercase ring-1', REG_STATUS[open.registration.registration_status].tone)}>
                {REG_STATUS[open.registration.registration_status].label}
              </span>
            </div>
            {highlight === open.event.event_id && justRegistered && (
              <div className="mt-4 rounded-lg border border-blood-500/40 bg-blood-900/30 p-3 text-sm text-parchment-200">
                <p className="font-display text-[0.65rem] tracking-[0.22em] text-gold-300 uppercase">You're registered</p>
                <p className="mt-1">
                  {open.team && open.isLeader
                    ? `Share your team code so your members can join.${isDefaultTeamName(open.team.name) ? ' Your team has no name yet: add it below, it saves as you type.' : ''}`
                    : open.registration.registration_status === 'verified'
                      ? 'See you at the event.'
                      : 'Your payment is being verified. This page updates once it is confirmed.'}
                </p>
              </div>
            )}
            {open.team ? <ManageTeam entry={open} me={user!} highlight={highlight === open.event.event_id && justRegistered} /> : <p className="mt-4 text-sm text-parchment-300">This is a solo entry, so there is no team to manage.</p>}
            <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-blood-700/35 pt-4">
              <Link to={`/events?e=${open.event.event_id}`} className="btn btn-ghost">
                Event details
              </Link>
              {open.event.whatsapp_group_link && open.registration.registration_status === 'verified' && (
                <a href={open.event.whatsapp_group_link} target="_blank" rel="noreferrer" className="btn btn-ghost">
                  <MessageCircle className="size-3.5" aria-hidden /> WhatsApp group
                </a>
              )}
              <button
                onClick={() => {
                  setLeaving(open)
                  setManaging(null)
                }}
                className="btn ml-auto text-parchment-400 hover:text-blood-300"
              >
                Withdraw
              </button>
            </div>
          </div>
        )}
      </Modal>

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

      <Modal open={editing} onClose={() => setEditing(false)} title="Edit details">
        <CompleteProfile
          submitLabel="Save"
          onDone={() => {
            setEditing(false)
            toast({ kind: 'success', title: 'Details saved' })
          }}
        />
        <p className="mt-4 text-xs text-parchment-500">Your email is locked to your Google account.</p>
      </Modal>
    </div>
  )
}
