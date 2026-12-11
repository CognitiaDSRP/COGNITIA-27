import { useState } from 'react'
import { clearPendingOrder, readPending, savePendingOrder, singleKey } from '../../utils/pendingOrders'
import { cleanJoinCode } from '../../utils/joinCode'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Check, CheckCircle2, Clock, Copy, Crown, Hourglass, Lock, MessageCircle, UserPlus, Users, XCircle } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useMyEntries } from '../../hooks/queries'
import {
  displayName,
  fee,
  isDefaultTeamName,
  isProfileComplete,
  isTeamEvent,
  REG_STATUS,
  joinWithCode,
  registerFree,
  registrationWindow,
  schoolShort,
  yearLabel,
  startCheckout,
  submitPayment,
  teamRange,
  WINDOW_META,
  type TeamChoice,
} from '../../services/account'
import { ApiError, catalyst, type CCheckout, type CEvent, type CTeam } from '../../services/catalyst'
import { cn, fmtDateTime, rupees } from '../../utils/format'
import { CompleteProfile } from '../common/CompleteProfile'
import { PayStep } from '../common/PayStep'
import { FieldError, Modal, Spinner, WindowChip } from '../common/UI'
import { AddToCart } from '../cart/Cart'

export function JoinCode({ code }: { code: string | null }) {
  const [copied, setCopied] = useState(false)
  if (!code) return null
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(code)
        setCopied(true)
        setTimeout(() => setCopied(false), 1600)
      }}
      className="group inline-flex items-center gap-3 rounded-lg border border-[#b54953] bg-[#210c10] px-4 py-2 font-mono text-2xl tracking-[0.3em] text-parchment-50 hover:border-blood-400"
      aria-label={`Copy join code ${code}`}
    >
      {code}
      <span className="font-body text-xs tracking-normal text-parchment-400 group-hover:text-parchment-100">{copied ? 'Copied' : <Copy className="size-4" />}</span>
    </button>
  )
}

/** The registration box on an event page: sign-in, profile, team choice, payment, and "you're in". */
export function RegisterPanel({ event, inline }: { event: CEvent; inline?: boolean }) {
  const { user } = useAuth()
  const { pathname, search } = useLocation()
  const [open, setOpen] = useState(false)
  // browsing doesn't call the backend; the person's registrations load once they click Register
  const { data: entries } = useMyEntries({ passive: !open })
  const w = registrationWindow(event)
  const entry = entries?.find((x) => x.event.event_id === event.event_id)
  const price = fee(event)

  let cta
  if (entry) {
    const st = REG_STATUS[entry.registration.registration_status]
    const Icon = entry.registration.registration_status === 'verified' ? CheckCircle2 : entry.registration.registration_status === 'rejected' ? XCircle : Hourglass
    cta = (
      <div>
        <p className={cn('flex items-center gap-2 font-display text-sm tracking-[0.18em] uppercase', st.tone.split(' ')[0])}>
          <Icon className="size-4" aria-hidden /> {st.label}
        </p>
        {entry.team && (
          <div className="mt-4">
            <p className="font-display text-lg text-parchment-50">{isDefaultTeamName(entry.team.name) ? 'Unnamed team' : entry.team.name}</p>
            {entry.isLeader && isDefaultTeamName(entry.team.name) && (
              <Link to={`/profile?tab=events&event=${event.event_id}`} className="text-sm text-amber-300 underline underline-offset-4">
                Add a team name in Manage team
              </Link>
            )}
            <ul className="mt-2 space-y-1.5 text-sm text-parchment-200">
              {entry.team.members.map((m) => (
                <li key={m.id} className="flex items-center gap-2">
                  {m.id === entry.team!.leader_id ? <Crown className="size-3.5 text-gold-400" aria-label="Team leader" /> : <span className="size-3.5" />}
                  {displayName(m)}
                </li>
              ))}
            </ul>
            {entry.isLeader && entry.team.members_count < entry.team.max_team_size && (
              <div className="mt-4">
                <p className="mb-2 text-xs text-parchment-400">Share this code with your teammates:</p>
                <JoinCode code={entry.team.join_code} />
              </div>
            )}
            {!entry.team.is_valid && <p className="mt-3 text-sm text-amber-300">Needs at least {entry.team.min_team_size} members to compete.</p>}
          </div>
        )}
        {event.whatsapp_group_link && entry.registration.registration_status === 'verified' && (
          <a href={event.whatsapp_group_link} target="_blank" rel="noreferrer" className="btn btn-ghost mt-4 w-full">
            <MessageCircle className="size-4" aria-hidden /> Join the WhatsApp group
          </a>
        )}
        <Link to="/profile" className="mt-3 block text-center text-sm text-parchment-400 underline-offset-4 hover:text-parchment-100 hover:underline">
          Manage on your profile
        </Link>
      </div>
    )
  } else if (!WINDOW_META[w].canRegister) {
    const Icon = w === 'upcoming' ? Clock : XCircle
    cta = (
      <button disabled className="btn btn-ghost w-full">
        <Icon className="size-4" aria-hidden />
        {w === 'upcoming' && event.registration_start_date ? `Opens ${fmtDateTime(event.registration_start_date)}` : WINDOW_META[w].label}
      </button>
    )
  } else if (!user) {
    cta = (
      <Link to={`/login?next=${encodeURIComponent(pathname + search)}`} className="btn-ornate is-solid w-full">
        <Lock className="size-4" aria-hidden /> Sign in to register
      </Link>
    )
  } else {
    cta = (
      <button onClick={() => setOpen(true)} className="btn-ornate is-solid w-full">
        {/* an order opened earlier and not paid yet goes straight back to its payment step */}
        {loadPending(pendingKey(user.id, event.event_id)) ? 'Finish your payment' : isTeamEvent(event) ? 'Register · create or join a team' : 'Register now'}
      </button>
    )
  }

  return (
    <aside className={cn(inline ? 'rounded-2xl border border-[#66343a] bg-[#1a0f11] p-4 sm:p-5' : 'rounded-2xl border border-[#66343a] bg-[#231619] p-4 sm:p-6 lg:sticky lg:top-28')} aria-label="Registration">
      <WindowChip window={w} className="mb-4" />
      <p className="text-[0.62rem] font-bold tracking-[0.16em] text-[#ffa3a9] uppercase">Entry</p>
      <p className="mt-1 font-display text-3xl text-parchment-50">{rupees(price)}</p>
      {price > 0 && <p className="text-sm text-parchment-400">{isTeamEvent(event) ? 'per team · paid once by the leader · UPI' : 'per participant · UPI'}</p>}
      <dl className="my-6 space-y-2.5 border-y border-[#a33744]/40 py-5 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-parchment-400">Format</dt>
          <dd className="text-right text-parchment-100">{isTeamEvent(event) ? `Teams of ${teamRange(event)}` : 'Solo'}</dd>
        </div>
        {event.registration_end_date && (
          <div className="flex justify-between gap-4">
            <dt className="text-parchment-400">Registration closes</dt>
            <dd className="text-right text-parchment-100">{fmtDateTime(event.registration_end_date)}</dd>
          </div>
        )}
      </dl>
      {cta}
      {!entry && WINDOW_META[w].canRegister && (
        <>
          <AddToCart event={event} className="mt-3" />
          <p className="mt-2 text-center text-xs text-parchment-400">Several events? Add them to the cart and pay once.</p>
        </>
      )}
      {user && <RegisterDialog open={open} onClose={() => setOpen(false)} event={event} />}
    </aside>
  )
}

type Pending = { order: CCheckout; mode: 'create' | 'join'; code: string; teamName: string }
/** one unpaid order per signed-in user and event, kept in this browser until it is paid or cancelled */
const pendingKey = singleKey
const loadPending = (key: string) => readPending<Pending>(key)
const savePending = (key: string, p: Pending) => savePendingOrder(key, p)
const clearPending = clearPendingOrder

type Done = { status: 'verified' | 'awaiting_verification'; team?: CTeam; teamError?: string; joined?: boolean }
type Step = 'team' | 'review' | 'pay' | 'done'

/** The steps of one event registration, shown as a numbered track at the top of the dialog. */
function Track({ steps, at }: { steps: { id: Step; label: string }[]; at: Step }) {
  const i = steps.findIndex((s) => s.id === at)
  return (
    <ol className="mb-6 flex items-center gap-2 border-b border-[#a33744]/40 pb-5" aria-label="Registration steps">
      {steps.map((s, k) => (
        <li key={s.id} className="flex flex-1 items-center gap-2" aria-current={k === i ? 'step' : undefined}>
          <span
            className={cn(
              'grid size-6 shrink-0 place-items-center rounded-full border text-[0.7rem] font-semibold',
              k < i ? 'border-emerald-400/60 bg-emerald-400/15 text-emerald-300' : k === i ? 'border-blood-400 bg-blood-900/60 text-parchment-50' : 'border-white/15 text-parchment-400',
            )}
          >
            {k < i ? <Check className="size-3" aria-hidden /> : k + 1}
          </span>
          <span className={cn('hidden text-xs sm:inline', k === i ? 'text-parchment-50' : 'text-parchment-400')}>{s.label}</span>
          {k < steps.length - 1 && <span className="h-px flex-1 bg-blood-700/45" aria-hidden />}
        </li>
      ))}
    </ol>
  )
}

function RegisterDialog({ open, onClose, event }: { open: boolean; onClose: () => void; event: CEvent }) {
  const { user } = useAuth()
  const qc = useQueryClient()
  const nav = useNavigate()
  const team = isTeamEvent(event)
  const price = fee(event)
  // an order that was opened but not paid for yet (dialog closed, page reloaded) is picked up again
  const pKey = pendingKey(user?.id, event.event_id)
  const [pending] = useState(() => loadPending(pKey))
  const [step, setStep] = useState<Step>(pending ? 'pay' : team ? 'team' : 'review')
  const [mode, setMode] = useState<'create' | 'join'>(pending?.mode ?? 'create')
  const [teamName, setTeamName] = useState(pending?.teamName ?? '')
  const [code, setCode] = useState(pending?.code ?? '')
  const [teamErr, setTeamErr] = useState<string | null>(null)
  const [agreed, setAgreed] = useState(!!pending)
  const [agreeErr, setAgreeErr] = useState(false)
  const [order, setOrder] = useState<CCheckout | null>(pending?.order ?? null)
  const [done, setDone] = useState<Done | null>(null)
  const [leaving, setLeaving] = useState(false)

  // the entry fee is paid once per team, by the leader: joining a team with its code costs nothing
  const joining = team && mode === 'join'
  const payable = price > 0 && !joining
  const steps: { id: Step; label: string }[] = [
    ...(team ? [{ id: 'team' as const, label: 'Team' }] : []),
    { id: 'review', label: 'Review' },
    ...(payable ? [{ id: 'pay' as const, label: 'Payment' }] : []),
    { id: 'done', label: payable ? 'Submitted' : joining ? 'Joined' : 'Confirmed' },
  ]

  // after registering: a moment on the confirmation, then on to the person's events (the timeline),
  // where the new entry shows its team code and the prompt to name the team in Manage Team
  const finish = (d: Done) => {
    setDone(d)
    setStep('done')
    setTimeout(() => {
      onClose()
      nav(`/profile?tab=events&event=${event.event_id}&new=1`)
    }, 1600)
  }

  const choice = (): TeamChoice => (!team ? { kind: 'solo' } : mode === 'join' ? { kind: 'join', code } : { kind: 'create', name: teamName })

  const go = useMutation({
    mutationFn: async () => {
      if (joining) {
        const t = await joinWithCode(code)
        const mine = await catalyst.registrations.mine().catch(() => [])
        const status: Done['status'] = mine.find((r) => r.event_id === event.event_id)?.registration_status === 'verified' ? 'verified' : 'awaiting_verification'
        return { kind: 'joined' as const, team: t, status }
      }
      if (price > 0) return { kind: 'paid' as const, order: await startCheckout(event, choice()) }
      return { kind: 'free' as const, team: await registerFree(event, user!, choice()) }
    },
    onSuccess: (r) => {
      if (r.kind === 'joined') {
        finish({ status: r.status, team: r.team, joined: true })
      } else if (r.kind === 'paid') {
        setOrder(r.order)
        savePending(pKey, { order: r.order, mode, code, teamName })
        setStep('pay')
      } else {
        finish({ status: 'verified', team: r.team })
      }
      qc.invalidateQueries({ queryKey: ['mine'] })
    },
    onError: () => qc.invalidateQueries({ queryKey: ['mine'] }),
  })

  const close = () => {
    onClose()
    setLeaving(false)
    // keep an unpaid order: opening the dialog again goes straight back to payment
    if (step === 'pay') return
    setTimeout(() => {
      setStep(team ? 'team' : 'review')
      setDone(null)
      setOrder(null)
      setCode('')
      setTeamName('')
      setTeamErr(null)
      setAgreed(false)
      go.reset()
    }, 300)
  }

  const err = go.error instanceof ApiError ? go.error.message : go.error ? 'Something went wrong. Please try again.' : null
  const title = step === 'done' ? (done?.status === 'verified' ? "You're registered" : 'Payment submitted') : step === 'pay' ? 'Pay and submit proof' : 'Register'

  let body
  if (user && !isProfileComplete(user)) {
    body = (
      <>
        <p className="mb-5 text-parchment-300">Before your first registration, complete your details. The event team uses them to reach you.</p>
        <CompleteProfile submitLabel="Save" />
      </>
    )
  } else if (step === 'done' && done) {
    const leader = done.team && done.team.leader_id === user!.id
    body = (
      <div className="text-center">
        {done.status === 'verified' ? <CheckCircle2 className="mx-auto size-14 text-emerald-300" aria-hidden /> : <Hourglass className="mx-auto size-14 text-amber-300" aria-hidden />}
        <p className="mt-4 text-parchment-200">
          {done.joined ? (
            <>
              You joined the team for <strong className="text-parchment-50">{event.name}</strong>.{' '}
              {price > 0 && (done.status === 'verified' ? 'Your leader has paid the entry for the whole team.' : "Your leader's payment covers your entry; you're confirmed as soon as it is verified.")}
            </>
          ) : done.status === 'verified' ? (
            <>
              You are registered for <strong className="text-parchment-50">{event.name}</strong>.
            </>
          ) : (
            <>
              Your payment for <strong className="text-parchment-50">{event.name}</strong> is submitted with its screenshot. You're confirmed once the team verifies it, usually within a day.
            </>
          )}
        </p>
        {done.teamError && <p className="mt-4 rounded-lg border border-amber-400/40 bg-amber-900/20 p-3 text-left text-sm text-amber-200">{done.teamError}</p>}
        {done.team && (
          <div className="mt-6 rounded-xl border border-[#66343a] bg-[#1a0f11] p-5">
            <p className="text-sm text-parchment-400">{leader ? 'Your team' : 'You joined'}</p>
            <p className="font-deco text-2xl leading-tight text-gold-300">{isDefaultTeamName(done.team.name) ? 'Unnamed team' : done.team.name}</p>
            <p className="mt-1 text-sm text-parchment-400">
              {done.team.members_count} of {done.team.max_team_size} members{done.team.members_count < done.team.min_team_size ? ` · needs ${done.team.min_team_size} to compete` : ''}
            </p>
            {leader && done.team.members_count < done.team.max_team_size && (
              <>
                <p className="mt-4 mb-2 text-sm text-parchment-300">Teammates join with this code{price > 0 ? ' (your payment covers them)' : ''}:</p>
                <JoinCode code={done.team.join_code} />
              </>
            )}
          </div>
        )}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            className="btn-ornate is-solid"
            onClick={() => {
              close()
              nav(`/profile?tab=events&event=${event.event_id}`)
            }}
          >
            View my events
          </button>
          <button className="btn btn-ghost" onClick={close}>
            Browse more events
          </button>
        </div>
      </div>
    )
  } else if (step === 'pay' && order) {
    body = (
      <PayStep
        order={order}
        onSubmit={async (utr, url) => {
          const r = await submitPayment(order, utr, url, event, user!, choice())
          clearPending(pKey)
          qc.invalidateQueries({ queryKey: ['mine'] })
          const own = r.team ?? (await catalyst.teams.mineAsLeader().catch(() => [])).find((t) => t.event_id === event.event_id)
          finish({ status: 'awaiting_verification', team: own, teamError: r.teamError })
        }}
      />
    )
  } else if (step === 'team') {
    body = (
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          if (mode === 'join' && !/^[A-HJ-NP-Z2-9]{7}$/.test(code.trim().toUpperCase())) return setTeamErr('Join codes are 7 letters and digits, like A7K9M2P.')
          if (mode === 'create' && teamName.trim().length > 120) return setTeamErr('Keep the team name under 120 characters.')
          setTeamErr(null)
          setStep('review')
        }}
      >
        <fieldset>
          <legend className="label">Teams of {teamRange(event)} members</legend>
          <div className="grid gap-3 min-[420px]:grid-cols-2" role="radiogroup">
            {(
              [
                ['create', Users, 'Create a team', 'You lead it and get a code to share'],
                ['join', UserPlus, 'Join a team', 'Use the code your leader shared'],
              ] as const
            ).map(([m, Icon, t, s]) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={mode === m}
                onClick={() => {
                  setMode(m)
                  setTeamErr(null)
                }}
                className={cn('flex flex-col items-start gap-1 rounded-xl border p-4 text-left transition', mode === m ? 'border-blood-500/70 bg-blood-900/50 text-parchment-50' : 'border-[#66343a] bg-[#1a0f11] text-parchment-300 hover:border-blood-500/50')}
              >
                <Icon className="size-5" aria-hidden />
                <span className="font-deco text-[1.1rem] leading-tight text-gold-300">{t}</span>
                <span className="text-xs opacity-80">{s}</span>
              </button>
            ))}
          </div>
          {mode === 'create' ? (
            <div className="mt-5">
              <label htmlFor="team-name" className="label">
                Team name <span className="text-parchment-400">(optional, you can change it later)</span>
              </label>
              <input id="team-name" className="field" maxLength={120} placeholder="e.g. The Night's Code" value={teamName} onChange={(e) => setTeamName(e.target.value)} aria-describedby="team-err" />
            </div>
          ) : (
            <div className="mt-5">
              <label htmlFor="join-code" className="label">
                Join code
              </label>
              <input
                id="join-code"
                className="field font-mono text-lg tracking-[0.3em] uppercase"
                maxLength={16}
                placeholder="A7K9M2P"
                autoComplete="off"
                value={code}
                onChange={(e) => setCode(cleanJoinCode(e.target.value))}
                aria-invalid={!!teamErr}
                aria-describedby="team-err"
              />
              <p className="mt-1.5 text-xs text-parchment-400">{price > 0 ? `No payment for you: the team's ${rupees(price)} entry is paid once, by your leader. ` : ''}Your leader shares this code after registering.</p>
            </div>
          )}
          <FieldError id="team-err" message={teamErr ?? undefined} />
        </fieldset>
        <button type="submit" className="btn-ornate is-solid mt-6 w-full">
          Continue
        </button>
      </form>
    )
  } else {
    const rows: [string, string][] = [
      ['Name', displayName(user!)],
      ['Email', user!.email],
      ...(user!.university_id ? ([['University ID', user!.university_id]] as [string, string][]) : []),
      ['School', user!.school_name ? schoolShort(user!.school_name) : '—'],
      ...(user!.year_of_study ? ([['Year', yearLabel(user!.year_of_study)]] as [string, string][]) : []),
      ['Phone', user!.phone_number ?? '—'],
    ]
    body = (
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          if (!agreed) return setAgreeErr(true)
          go.mutate()
        }}
      >
        {/* one plain summary: the event, then you */}
        <div className="rounded-xl border border-[#66343a] bg-[#1a0f11]">
          <div className="p-4">
            <p className="font-deco text-[1.45rem] leading-tight text-gold-300">{event.name}</p>
            <p className="mt-1 text-sm text-parchment-400">
              {event.start_time ? fmtDateTime(event.start_time) : 'Date to be announced'} · {event.venue}
            </p>
            <p className="mt-2 text-sm text-parchment-200">
              {!team ? 'Solo entry' : mode === 'join' ? `Joining team ${code.toUpperCase()}` : `New team${teamName.trim() ? `: ${teamName.trim()}` : ''}`} · {joining ? (price > 0 ? 'Covered by your leader' : 'Free') : price > 0 ? `${rupees(price)} by UPI${team ? ' for the team' : ''}` : 'Free'}
            </p>
          </div>
          <div className="border-t border-[#a33744]/40 p-4">
            <div className="flex items-center justify-between">
              <p className="text-[0.62rem] font-bold tracking-[0.16em] text-[#ffa3a9] uppercase">You</p>
              <Link to="/profile?tab=account" onClick={close} className="text-xs text-parchment-400 underline-offset-4 hover:text-parchment-100 hover:underline">
                Edit details
              </Link>
            </div>
            <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
              {rows.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-parchment-400">{k}</dt>
                  <dd className="truncate text-parchment-50">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
        <label className={cn('mt-5 flex items-start gap-3 text-sm', agreeErr && !agreed ? 'text-blood-200' : 'text-parchment-300')}>
          <input
            type="checkbox"
            className="mt-0.5 size-4 accent-[#d6121f]"
            checked={agreed}
            onChange={(e) => {
              setAgreed(e.target.checked)
              setAgreeErr(false)
            }}
          />
          <span>
            My details are correct and I accept the event rules
            {event.rulebook_url && (
              <>
                {' '}
                (
                <a href={event.rulebook_url} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                  read the rulebook
                </a>
                )
              </>
            )}
            .
          </span>
        </label>
        {agreeErr && !agreed && <p className="mt-1 text-sm text-blood-300">Tick the box to continue.</p>}
        {err && (
          <p role="alert" className="mt-5 rounded-lg border border-blood-500/50 bg-blood-900/40 p-3 text-sm text-blood-200">
            {err}
          </p>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          {team && (
            <button type="button" className="btn btn-ghost" onClick={() => setStep('team')}>
              Back
            </button>
          )}
          <button type="submit" disabled={go.isPending} className="btn-ornate is-solid flex-1">
            {go.isPending && <Spinner />} {joining ? 'Join team' : price > 0 ? `Continue to payment · ${rupees(price)}` : 'Confirm registration'}
          </button>
        </div>
      </form>
    )
  }

  return (
    <Modal open={open} onClose={() => (step === 'pay' && !leaving ? setLeaving(true) : close())} title={title} wide>
      {(!user || isProfileComplete(user)) && <Track steps={steps} at={step} />}
      {step === 'pay' && leaving && (
        <div role="alertdialog" aria-label="Leave payment" className="mb-5 rounded-xl border border-amber-400/40 bg-amber-900/20 p-4 text-sm text-amber-100">
          <p>Your payment proof isn't submitted yet, so you aren't registered. If you close now, this order is kept: open Register again to finish it.</p>
          <div className="mt-3 flex gap-3">
            <button type="button" className="btn-ornate is-solid" onClick={() => setLeaving(false)}>
              Keep going
            </button>
            <button type="button" className="btn btn-ghost" onClick={close}>
              Close for now
            </button>
          </div>
        </div>
      )}
      {body}
    </Modal>
  )
}
