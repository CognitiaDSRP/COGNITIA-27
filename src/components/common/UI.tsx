import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Home, X, type LucideIcon } from 'lucide-react'
import { cn } from '../../utils/format'
import { lockPageScroll } from '../../utils/scrollLock'
import { WINDOW_META, type Window } from '../../services/account'
import { Divider } from './Ornaments'
import { PhoneHero } from './Phone'

export function SectionHeading({
  eyebrow,
  title,
  intro,
  align = 'center',
  action,
}: {
  eyebrow?: string
  title: ReactNode
  intro?: ReactNode
  align?: 'center' | 'left'
  action?: ReactNode
}) {
  return (
    <div className={cn('mb-10', align === 'center' ? 'mx-auto max-w-2xl text-center' : 'flex flex-wrap items-end justify-between gap-4')}>
      <div className={align === 'center' ? '' : 'max-w-2xl'}>
        {eyebrow && <p className="chapter-label mb-3">{eyebrow}</p>}
        <h2 className="text-3xl font-normal sm:text-5xl">{title}</h2>
        {align === 'center' && <Divider className="mx-auto mt-4 w-48" />}
        {intro && <p className="mt-4 text-parchment-300">{intro}</p>}
      </div>
      {action}
    </div>
  )
}

/**
 * Page header, kept clean: a small gold eyebrow, the title in wide-spaced serif capitals,
 * a thin gold rule and one line of intro. Breadcrumbs are left out (the nav bar does that job).
 */
export function PageHeader({ eyebrow, title, intro, children }: { eyebrow?: string; title: string; intro?: ReactNode; crumbs?: { label: string; to?: string }[]; children?: ReactNode }) {
  return (
    <>
    <PhoneHero eyebrow={eyebrow} title={title} intro={intro}>{children}</PhoneHero>
    <header className="relative isolate hidden pt-28 pb-8 sm:pt-32 sm:pb-10 md:block">
      <div className="container-x">
        {eyebrow && (
          <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="mb-3 text-sm font-semibold text-parchment-300">
            {eyebrow}
          </motion.p>
        )}
        <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.05, ease: [0.22, 1, 0.36, 1] }} className="page-title">
          {title}
        </motion.h1>
        <motion.span initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.8, delay: 0.2 }} className="mt-4 block h-px w-24 origin-left bg-gradient-to-r from-gold-400 to-transparent" aria-hidden />
        {intro && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.7, delay: 0.25 }} className="mt-4 max-w-2xl text-[1.05rem] text-parchment-300">
            {intro}
          </motion.p>
        )}
        {children && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.3 }} className="mt-7">
            {children}
          </motion.div>
        )}
      </div>
    </header>
    </>
  )
}

export function Breadcrumbs({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-1.5 text-sm text-parchment-400">
        <li>
          <Link to="/" className="inline-flex items-center gap-1 hover:text-gold-200">
            <Home className="size-3.5" aria-hidden /> Home
          </Link>
        </li>
        {items.map((c, i) => (
          <li key={i} className="flex items-center gap-1.5">
            <ChevronRight className="size-3.5 text-gold-600" aria-hidden />
            {c.to ? (
              <Link to={c.to} className="hover:text-gold-200">
                {c.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-parchment-200">
                {c.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

export function WindowChip({ window: w, className }: { window: Window; className?: string }) {
  const m = WINDOW_META[w]
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-display text-[0.65rem] font-semibold tracking-[0.18em] uppercase ring-1', m.tone, className)}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {m.label}
    </span>
  )
}

export function EmptyState({ icon: Icon, title, body, action }: { icon: LucideIcon; title: string; body?: ReactNode; action?: ReactNode }) {
  return (
    <div className="panel mx-auto flex max-w-lg flex-col items-center px-6 py-12 text-center">
      <div className="mb-4 grid size-12 place-items-center rounded-full border border-blood-500/50 bg-ink-950">
        <Icon className="size-5 text-blood-300" aria-hidden />
      </div>
      <h3 className="text-lg font-normal tracking-[0.05em] uppercase">{title}</h3>
      {body && <p className="mt-2 text-parchment-300">{body}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

export function ErrorState({ title = 'Unable to load this section', body = 'Something went wrong while loading this. Check your connection and try again.', onRetry }: { title?: string; body?: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="panel mx-auto max-w-lg border-blood-500/50 px-6 py-10 text-center">
      <h3 className="text-lg font-normal tracking-[0.05em] text-blood-300 uppercase">{title}</h3>
      <p className="mt-2 text-parchment-300">{body}</p>
      {onRetry && (
        <button onClick={onRetry} className="btn btn-ghost mt-6">
          Try again
        </button>
      )}
    </div>
  )
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  // keep the latest onClose without re-running the effect (which would steal focus on every render)
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  })
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const onKey = (e: KeyboardEvent) => {
      if (ref.current !== Array.from(document.querySelectorAll('[aria-modal="true"]')).at(-1)) return
      if (e.key === 'Escape') closeRef.current()
      if (e.key === 'Tab' && ref.current) {
        const f = Array.from(ref.current.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')).filter((el) => el.getClientRects().length > 0 && !el.matches(':disabled'))
        if (!f.length) return
        const first = f[0]
        const last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          last.focus()
          e.preventDefault()
        } else if (!e.shiftKey && document.activeElement === last) {
          first.focus()
          e.preventDefault()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    const unlock = lockPageScroll()
    const focus = setTimeout(() => ref.current?.querySelector<HTMLElement>('input, button')?.focus({ preventScroll: true }), 50)
    return () => {
      clearTimeout(focus)
      document.removeEventListener('keydown', onKey)
      unlock()
      prev?.focus({ preventScroll: true })
    }
  }, [open])

  // Portal to <body>: panels use backdrop-filter, which would trap position:fixed children.
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[90] flex items-end justify-center p-0 sm:items-center sm:p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/80" onClick={onClose} aria-hidden />
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            className={cn('relative flex max-h-[min(92dvh,calc(100dvh-1rem))] w-full flex-col overflow-hidden rounded-t-2xl border border-[#66343a] bg-[#231619] shadow-[0_30px_80px_-20px_rgba(0,0,0,.9),inset_0_1px_0_rgb(255_163_169/.08)] sm:rounded-2xl', wide ? 'sm:max-w-2xl' : 'sm:max-w-md')}
          >
            <div className="flex shrink-0 items-center justify-between gap-3 px-4 pt-3 pb-2 sm:px-8 sm:pt-7">
              <h2 className="font-deco text-[1.45rem] leading-tight text-gold-300">{title}</h2>
              <button onClick={onClose} className="grid size-10 shrink-0 place-items-center rounded-full border border-[#b54953] bg-[#210c10] text-parchment-100 hover:bg-blood-800" aria-label="Close dialog">
                <X className="size-4" />
              </button>
            </div>
            <div className="min-h-0 overflow-y-auto overscroll-contain px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-8 sm:pb-8">
              {children}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel = 'Confirm',
  danger,
  busy,
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  body: ReactNode
  confirmLabel?: string
  danger?: boolean
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <Modal open={open} onClose={onCancel} title={title}>
      <div className="text-parchment-300">{body}</div>
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button onClick={onCancel} className="btn btn-ghost">
          Go back
        </button>
        <button onClick={onConfirm} disabled={busy} className={cn('btn', danger ? 'btn-primary' : 'btn-gold')}>
          {busy ? 'Working…' : confirmLabel}
        </button>
      </div>
    </Modal>
  )
}

export function Pagination({ page, pages, onChange }: { page: number; pages: number; onChange: (p: number) => void }) {
  if (pages <= 1) return null
  return (
    <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-2">
      <button className="btn btn-ghost px-3" onClick={() => onChange(page - 1)} disabled={page === 1} aria-label="Previous page">
        <ChevronLeft className="size-4" />
      </button>
      {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
        <button
          key={p}
          onClick={() => onChange(p)}
          aria-current={p === page ? 'page' : undefined}
          className={cn('size-10 rounded-md font-display text-sm font-bold', p === page ? 'bg-gold-400 text-[#2a1606]' : 'text-parchment-300 hover:bg-ink-700')}
        >
          {p}
        </button>
      ))}
      <button className="btn btn-ghost px-3" onClick={() => onChange(page + 1)} disabled={page === pages} aria-label="Next page">
        <ChevronRight className="size-4" />
      </button>
    </nav>
  )
}

export function Spinner({ className }: { className?: string }) {
  return <span className={cn('inline-block size-4 animate-spin rounded-full border-2 border-current border-r-transparent', className)} aria-hidden />
}

export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p id={id} className="mt-1.5 text-sm text-blood-300">
      {message}
    </p>
  )
}

