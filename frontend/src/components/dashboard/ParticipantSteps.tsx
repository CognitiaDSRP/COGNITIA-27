import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { BadgeCheck, Check, ChevronRight, IdCard, LogIn, ReceiptText, Swords, type LucideIcon } from 'lucide-react'
import type { CTransaction, CUser } from '../../services/catalyst'
import { fee, isProfileComplete, isTeamEvent, type MyEntry } from '../../services/account'
import { cn } from '../../utils/format'

export interface Step {
  key: string
  title: string
  icon: LucideIcon
  done: boolean
  /** what to do now, shown when this is the current step */
  hint: string
  cta?: { label: string; to: string }
}

/** Where a participant is on the road from signing in to a confirmed entry. */
export function participantSteps(user: CUser, entries: MyEntry[], payments: CTransaction[]): Step[] {
  const any = entries.length > 0
  const waitingTeam = entries.filter((e) => isTeamEvent(e.event)).find((e) => !e.team?.is_valid)
  const paidEntries = entries.filter((e) => fee(e.event) > 0)
  const rejected = entries.find((e) => e.registration.registration_status === 'rejected')
  const pending = entries.find((e) => e.registration.registration_status === 'awaiting_verification')
  return [
    { key: 'signin', title: 'Signed in', icon: LogIn, done: true, hint: 'You are signed in with Google.' },
    {
      key: 'profile',
      title: 'Complete profile',
      icon: IdCard,
      done: isProfileComplete(user),
      hint: 'Confirm your name and add your university ID, school, year of study and phone. The rest of the site opens once this is saved.',
    },
    {
      // matches the register dialog: team (create, or join with the leader's code) → review → payment → submitted
      key: 'event',
      title: 'Register for an event',
      icon: Swords,
      done: any,
      hint: 'Open an event, read its rules and press Register. For a team event you create a team or enter your leader’s join code right there, before paying.',
      cta: { label: 'Browse events', to: '/events' },
    },
    {
      key: 'pay',
      title: 'Payment proof',
      icon: ReceiptText,
      done: any && (paidEntries.length === 0 || payments.length > 0),
      hint: 'Paid events: pay by UPI, then upload the screenshot with its UTR number while registering. Free events skip this.',
      cta: { label: 'Browse events', to: '/events' },
    },
    {
      key: 'confirmed',
      title: 'Confirmed',
      icon: BadgeCheck,
      done: any && !waitingTeam && entries.every((e) => e.registration.registration_status === 'verified'),
      hint: rejected
        ? `Your payment for ${rejected.event.name} was rejected. Check the UTR, or reach the team from the Contact page.`
        : pending
          ? `An organiser is checking your payment for ${pending.event.name}. You will see it confirmed here.`
          : waitingTeam
            ? `${waitingTeam.event.name} needs at least ${waitingTeam.event.min_team_size} members to compete. ${waitingTeam.isLeader ? `Share your join code ${waitingTeam.team?.join_code ?? ''} with your teammates; they join with it from the event page or their profile, at no charge.` : 'Ask your leader to bring in the rest.'}`
            : 'Once confirmed, your pass is ready and the event’s WhatsApp group opens up.',
      cta: rejected
        ? { label: 'Contact the team', to: '/contact' }
        : pending
          ? { label: 'See payments', to: '/profile?tab=payments' }
          : waitingTeam
            ? { label: 'Manage team', to: `/profile?tab=events&event=${waitingTeam.event.event_id}` }
            : undefined,
    },
  ]
}

/**
 * The guide: five stops on one line, done ones ticked, the current one lit, and under it a
 * sentence saying what to do next. No boxes: just the line, the stops and the words.
 */
export function ParticipantSteps({ steps }: { steps: Step[] }) {
  const current = steps.findIndex((s) => !s.done)
  const now = current === -1 ? null : steps[current]
  const doneCount = steps.filter((s) => s.done).length
  const progress = (current === -1 ? steps.length - 1 : current) / (steps.length - 1)
  return (
    <section aria-labelledby="steps-h">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <div>
          <p className="font-display text-[0.6rem] tracking-[0.3em] text-gold-400 uppercase">Your path to the arena</p>
          <h2 id="steps-h" className="mt-1 font-display text-xl leading-tight tracking-[0.04em] text-parchment-50 uppercase">
            {now ? (
              <>
                <span className="text-blood-300">Step {current + 1}.</span> {now.title}
              </>
            ) : (
              'You are all set'
            )}
          </h2>
        </div>
        <p className="font-display text-[0.62rem] tracking-[0.22em] text-parchment-400 uppercase">
          {doneCount} of {steps.length} done
        </p>
      </div>

      <ol className="relative mt-5 grid grid-cols-5">
        {/* the line, and the gold part of it that is already walked */}
        <span className="absolute top-[15px] right-[10%] left-[10%] h-px bg-white/10" aria-hidden />
        <motion.span
          className="absolute top-[15px] left-[10%] h-px origin-left bg-gradient-to-r from-emerald-400/70 to-blood-500"
          style={{ width: '80%' }}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: progress }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          aria-hidden
        />
        {steps.map((s, i) => {
          const isNow = i === current
          return (
            <li key={s.key} aria-current={isNow ? 'step' : undefined} className="relative flex min-w-0 flex-col items-center px-0.5 text-center">
              <span
                className={cn(
                  'relative grid size-8 place-items-center rounded-full border bg-ink-950 transition',
                  s.done ? 'border-emerald-400/70 text-emerald-300' : isNow ? 'border-blood-400 text-parchment-50 shadow-[0_0_0_4px_rgba(214,18,31,.15)]' : 'border-white/15 text-parchment-500',
                )}
              >
                {s.done ? <Check className="size-4" aria-hidden /> : <s.icon className="size-4" aria-hidden />}
              </span>
              <span className={cn('mt-2 text-[0.68rem] leading-tight sm:text-[0.8rem]', isNow ? 'text-parchment-50' : s.done ? 'text-parchment-200' : 'text-parchment-400')}>{s.title}</span>
              <span className="sr-only">{s.done ? '(done)' : isNow ? '(current step)' : '(to do)'}</span>
            </li>
          )
        })}
      </ol>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-2xl border-l-2 border-blood-500/70 pl-3 text-[0.92rem] leading-snug text-parchment-200">{now ? now.hint : 'Every entry is confirmed. Your pass is ready; see you at the fest.'}</p>
        {now?.cta && (
          <Link to={now.cta.to} className="btn-ornate is-solid shrink-0">
            {now.cta.label} <ChevronRight className="size-4" aria-hidden />
          </Link>
        )}
      </div>
    </section>
  )
}
