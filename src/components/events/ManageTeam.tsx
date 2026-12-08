import { useEffect, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Check, Crown, Lock, UserMinus } from 'lucide-react'
import { useToast } from '../../context/ToastContext'
import { displayName, teamEditable, isDefaultTeamName, type MyEntry } from '../../services/account'
import { ApiError, catalyst, type CUser } from '../../services/catalyst'
import { cn, fmtDate } from '../../utils/format'
import { Spinner } from '../common/UI'
import { JoinCode } from './RegisterPanel'

/**
 * "Manage team": the team code with its share prompt, the team name (saved the moment it is
 * entered) and the member list. Name and members can be changed until the day of the event.
 */
export function ManageTeam({ entry, me, highlight }: { entry: MyEntry; me: CUser; highlight?: boolean }) {
  const t = entry.team!
  const qc = useQueryClient()
  const toast = useToast()
  const open = teamEditable(entry.event) && !entry.teamLocked
  const leader = entry.isLeader
  const [name, setName] = useState(isDefaultTeamName(t.name) ? '' : t.name ?? '')
  const [saved, setSaved] = useState<'idle' | 'saving' | 'saved'>('idle')
  const last = useRef(t.name ?? '')
  const refresh = () => qc.invalidateQueries({ queryKey: ['mine'] })
  const fail = (e: unknown) => toast({ kind: 'error', title: e instanceof ApiError ? e.message : 'Something went wrong.' })

  // PATCH the name as soon as it is entered: shortly after typing stops, and on leaving the field
  const save = async (value: string) => {
    const v = value.trim()
    if (!v || v === last.current) return
    setSaved('saving')
    try {
      await catalyst.teams.rename(t.id, v)
      last.current = v
      setSaved('saved')
      refresh()
    } catch (e) {
      setSaved('idle')
      fail(e)
    }
  }
  useEffect(() => {
    if (!leader || !open) return
    const id = setTimeout(() => save(name), 900)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name])

  const act = useMutation({ mutationFn: (f: () => Promise<unknown>) => f(), onSuccess: refresh, onError: fail })
  const unnamed = isDefaultTeamName(last.current)

  return (
    <section aria-label="Manage team" className={cn('mt-5 border-t border-blood-700/45 pt-5', highlight && 'glow-border is-on -mx-2 px-2')}>
      <div className="flex items-center justify-between gap-3">
        <p className="font-display text-[0.68rem] tracking-[0.28em] text-gold-400 uppercase">Manage team</p>
        <span className={cn('text-xs', t.is_valid ? 'text-parchment-400' : 'text-amber-300')}>
          {t.members_count}/{t.max_team_size} members{!t.is_valid && ` · needs ${t.min_team_size}`}
        </span>
      </div>

      {/* team code beside the team, with the share prompt */}
      {leader && open && (
        <div className="mt-3 flex flex-wrap items-center gap-4">
          <JoinCode code={t.join_code} />
          <p className="max-w-56 text-sm text-parchment-200">Share this team code for members to join your team.</p>
        </div>
      )}

      {leader && open ? (
        <div className="mt-4">
          <label htmlFor={`team-name-${t.id}`} className="label">
            Team name
          </label>
          <div className="relative">
            <input
              id={`team-name-${t.id}`}
              data-team-name
              className="field pr-10"
              maxLength={120}
              placeholder="Add your team name"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                setSaved('idle')
              }}
              onBlur={() => save(name)}
            />
            <span className="absolute top-1/2 right-3 -translate-y-1/2 text-parchment-400" aria-live="polite">
              {saved === 'saving' ? <Spinner /> : saved === 'saved' ? <Check className="size-4 text-emerald-300" aria-label="Saved" /> : null}
            </span>
          </div>
          {unnamed && <p className="mt-1.5 text-sm text-amber-300">Your team has no name yet. Add one here; it saves as you type.</p>}
        </div>
      ) : (
        <p className="mt-3 font-display text-lg text-parchment-50">{isDefaultTeamName(t.name) ? 'Unnamed team' : t.name}</p>
      )}

      <ul className="mt-3 divide-y divide-blood-700/30">
        {t.members.map((m) => (
          <li key={m.id} className="flex items-center justify-between gap-3 py-2 text-sm">
            <span className="flex items-center gap-2 text-parchment-200">
              {m.id === t.leader_id ? <Crown className="size-3.5 text-gold-400" aria-label="Leader" /> : <span className="size-3.5" />}
              {displayName(m)}
              {m.id === me.id && <span className="text-parchment-500">(you)</span>}
            </span>
            {leader && open && m.id !== t.leader_id && (
              <span className="flex gap-3 text-xs">
                <button disabled={act.isPending} onClick={() => act.mutate(() => catalyst.teams.transferLeader(t.id, m.id))} className="text-parchment-400 hover:text-parchment-50">
                  Make leader
                </button>
                <button disabled={act.isPending} onClick={() => act.mutate(() => catalyst.teams.removeMember(t.id, m.id))} className="text-parchment-400 hover:text-blood-300" aria-label={`Remove ${displayName(m)}`}>
                  <UserMinus className="size-4" />
                </button>
              </span>
            )}
          </li>
        ))}
      </ul>

      {!leader && open && (
        <button disabled={act.isPending} onClick={() => act.mutate(() => catalyst.teams.removeMember(t.id, me.id))} className="mt-2 text-sm text-parchment-400 hover:text-blood-300">
          Leave team
        </button>
      )}
      {!open && (
        <p className="mt-2 flex items-center gap-2 text-sm text-parchment-400">
          <Lock className="size-3.5" aria-hidden /> The team is locked{entry.event.start_time ? ` since ${fmtDate(entry.event.start_time, { day: 'numeric', month: 'short' })}` : ''}, the day of the event.
        </p>
      )}
    </section>
  )
}
