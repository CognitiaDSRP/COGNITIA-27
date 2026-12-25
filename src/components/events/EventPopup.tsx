import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { CalendarDays, ExternalLink, FileText, IndianRupee, MapPin, Users, X } from 'lucide-react'
import { categoryMeta } from '../../config/categories'
import { houseOf } from '../../data/houses'
import { fee, isTeamEvent, teamRange } from '../../services/account'
import { fmtDateTime, fmtDay, fmtTime, rupees } from '../../utils/format'
import { lockPageScroll } from '../../utils/scrollLock'
import { eventImage } from './EventCard'
import { eventDownload, type FestEvent } from '../../data/events'
import { RegisterPanel } from './RegisterPanel'

/**
 * The event, popped up over the list: the poster grows out of its card (shared layout), then the
 * facts, the description, rulebook links and the registration box. `toRegister` scrolls straight
 * to the registration box (the card's Register button).
 */
export function EventPopup({ event, toRegister, onClose }: { event: FestEvent | null; toRegister?: boolean; onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const reg = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  })

  const id = event?.event_id
  useEffect(() => {
    if (id === undefined) return
    const prev = document.activeElement as HTMLElement | null
    const onKey = (e: KeyboardEvent) => {
      // a dialog opened from inside this one (the registration steps) handles its own Escape
      if (e.key === 'Escape' && document.querySelectorAll('[role="dialog"]').length === 1) closeRef.current()
    }
    document.addEventListener('keydown', onKey)
    const unlock = lockPageScroll()
    const t = setTimeout(() => {
      panel.current?.focus({ preventScroll: true })
      const p = content.current
      const r = reg.current
      if (toRegister && p && r) p.scrollTo({ top: p.scrollTop + r.getBoundingClientRect().top - p.getBoundingClientRect().top - 24, behavior: 'smooth' })
    }, 380)
    return () => {
      clearTimeout(t)
      document.removeEventListener('keydown', onKey)
      unlock()
      prev?.focus({ preventScroll: true })
    }
  }, [id, toRegister])

  return createPortal(
    <AnimatePresence>
      {event && (
        <motion.div key={event.event_id} className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          <div className="absolute inset-0 bg-black/80" onClick={onClose} aria-hidden />
          <motion.div
            ref={panel}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={event.name}
            initial={{ y: 40, opacity: 0, scale: 0.97 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 30, opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex max-h-[min(92dvh,calc(100dvh-1rem))] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-blood-700/40 bg-gradient-to-b from-ink-900 to-ink-950 shadow-[0_40px_120px_-30px_rgba(0,0,0,.9)] outline-none sm:rounded-2xl"
          >
            <div ref={content} className="min-h-0 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]">
              <PopupBody event={event} regRef={reg} />
            </div>
            <button onClick={onClose} className="absolute top-2 right-2 grid size-11 place-items-center rounded-full bg-ink-950/90 text-parchment-200 hover:text-parchment-50" aria-label="Close">
              <X className="size-5" />
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

function PopupBody({ event: e, regRef }: { event: FestEvent; regRef: React.RefObject<HTMLDivElement | null> }) {
  const meta = categoryMeta(e.category)
  const crest = houseOf(e.fest)?.crestSm
  const when =
    e.start_time && e.end_time
      ? `${fmtDateTime(e.start_time)} – ${fmtDay(e.start_time) === fmtDay(e.end_time) ? fmtTime(e.end_time) : fmtDateTime(e.end_time)}`
      : e.start_time
        ? fmtDateTime(e.start_time)
        : 'To be announced'
  const facts = [
    [CalendarDays, 'When', e.time_is_tentative ? `${when} (time to be confirmed)` : when],
    [MapPin, 'Where', e.venue],
    [Users, 'Team size', isTeamEvent(e) ? `Team (${teamRange(e)})` : 'Solo'],
    [IndianRupee, 'Entry fee', fee(e) && e.max_team_size > 1 ? `${rupees(fee(e))} per team · teammates join free` : rupees(fee(e))],
  ] as const
  const download = eventDownload(e)
  const links = [
    download && { href: download.href, label: `Download ${download.label.toLowerCase()}`, icon: FileText },
    e.unstop_url && { href: e.unstop_url, label: 'Unstop', icon: ExternalLink },
    e.whatsapp_group_link && { href: e.whatsapp_group_link, label: 'WhatsApp group', icon: ExternalLink },
  ].filter(Boolean) as { href: string; label: string; icon: typeof FileText }[]

  return (
    <>
      <div className="relative aspect-video overflow-hidden bg-ink-950 sm:aspect-[16/8]">
        <motion.img layoutId={`event-img-${e.event_id}`} src={eventImage(e, 'full')} alt="" className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900 via-ink-900/10 to-transparent" aria-hidden />
      </div>
      <div className="relative -mt-10 px-4 pb-6 sm:-mt-14 sm:px-8 sm:pb-8">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-blood-500/40 bg-ink-950/85 px-3 py-1 text-[0.62rem] font-semibold tracking-[0.18em] text-parchment-100 uppercase">
          {crest ? <img src={crest} alt="" className="-my-1.5 h-6 w-auto" /> : <meta.icon className="size-3" aria-hidden />} {meta.label}
        </span>
        <h2 className="page-title mt-3 text-[clamp(1.4rem,3.8vw,2.2rem)]">{e.name}</h2>
        {e.short_description && <p className="mt-1 text-parchment-300 italic">{e.short_description}</p>}

        <dl className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {facts.map(([Icon, label, value]) => (
            <div key={label} className="min-w-0 rounded-lg border border-blood-700/35 bg-ink-950/50 p-2.5 sm:p-3">
              <dt className="flex items-center gap-1.5 text-[0.6rem] font-semibold tracking-[0.2em] text-parchment-400 uppercase [&>svg]:text-blood-400/85">
                <Icon className="size-3" aria-hidden /> {label}
              </dt>
              <dd className="mt-1 text-sm wrap-anywhere text-parchment-100">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-6 grid gap-6 md:grid-cols-[1fr_280px]">
          <div className="min-w-0">
            {e.description ? (
              <div className="space-y-3 text-parchment-200">
                {e.description.split(/\n{2,}/).map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
            ) : (
              <p className="text-parchment-400 italic">Full details are coming soon.</p>
            )}
            {links.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {links.map((l) => (
                  <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-blood-500/45 px-4 py-2 text-[0.66rem] font-semibold tracking-[0.16em] text-parchment-100 uppercase transition hover:border-blood-300 hover:bg-blood-900/50 sm:min-h-0">
                    <l.icon className="size-3.5" aria-hidden /> {l.label}
                  </a>
                ))}
              </div>
            )}
          </div>
          <div ref={regRef}>
            <RegisterPanel event={e} inline />
          </div>
        </div>
      </div>
    </>
  )
}
