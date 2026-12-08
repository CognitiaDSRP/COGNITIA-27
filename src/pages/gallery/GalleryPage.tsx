import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Move3d, X } from 'lucide-react'
import { GALLERY, type GalleryItem } from '../../data/gallery'
import { useDocumentMeta } from '../../hooks/useDocumentMeta'
import { IMG } from '../../config/images'
import { cn } from '../../utils/format'
import { Globe } from '../../components/gallery/Globe'

/** the sphere looks fuller with more tiles than photos: repeat the set (fewer tiles on small screens) */
const tileCount = () => (typeof window !== 'undefined' && window.innerWidth < 640 ? 30 : 42)
/** how far (in screen heights) you scroll before the sphere has reached its corner */
const DOCK_AFTER = 0.6
/** sphere size once docked, as its radius in px */
const dockedRadius = (vw: number) => (vw < 640 ? 34 : 52)
/** pace of the photo drops: each flight's length, and the gap between one photo and the next */
const FLIGHT_MS = 1300
const GAP_MS = 240

/**
 * Gallery. The sphere builds (see Globe), then as you scroll it glides up into the top-right
 * corner, level with the "Gallery" heading, and keeps turning there. Every photo below is dropped
 * out of it: when a photo's place scrolls into view, the photo floats from the sphere into it,
 * slowly, one at a time. Landed photos stay until the next visit. Each photo has a short title and
 * a line; opening one widens it in place to show its story (no pop-up window).
 *
 * Cost: the sphere moves by one transform per scroll frame; each drop is a single Web Animation
 * on transform and opacity; opening a photo is a framer layout animation.
 */
export default function GalleryPage() {
  useDocumentMeta('Gallery', 'Moments from the realm of Cognitia.')
  const reduce = useReducedMotion()
  const [open, setOpen] = useState<string | null>(null)
  /** the photo shown in the photo window (opened from the sphere), as its place in GALLERY */
  const [viewing, setViewing] = useState<number | null>(null)
  const [n] = useState(tileCount)
  const tiles = useMemo(() => Array.from({ length: Math.max(GALLERY.length, n) }, (_, i) => GALLERY[i % GALLERY.length]), [n])
  const dock = useRef<HTMLDivElement>(null)
  const hint = useRef<HTMLParagraphElement>(null)
  const band = useRef<HTMLDivElement>(null)
  const [docked, setDocked] = useState(false)

  // glide the sphere into the top-right corner as the page scrolls
  useEffect(() => {
    let raf = 0
    const apply = () => {
      raf = 0
      const el = dock.current
      if (!el) return
      const vw = document.documentElement.clientWidth
      const vh = window.innerHeight
      const p = Math.min(1, Math.max(0, window.scrollY / (vh * DOCK_AFTER)))
      const e = p * p * (3 - 2 * p) // smoothstep
      const radius = Math.max(130, Math.min(vw * (vw < 640 ? 0.44 : 0.4), (vh - 64) * 0.43, 470))
      // dock in the top-right corner, where the "Gallery" heading starts (the heading itself scrolls away)
      const R = dockedRadius(vw)
      const s = R / radius
      const pad = vw >= 1024 ? 32 : vw >= 640 ? 24 : 16
      const right = Math.min(vw, (vw + 1280) / 2) - pad
      const tx = right - R - vw / 2
      const ty = (vw < 640 ? 116 : 128) - (64 + (vh - 64) / 2)
      el.style.transform = `translate3d(${tx * e}px, ${ty * e}px, 0) scale(${1 - (1 - s) * e})`
      if (hint.current) hint.current.style.opacity = String(1 - Math.min(1, p * 3))
      setDocked(p > 0.6)
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(apply)
    }
    apply()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  // drop the photos out of the sphere as their places come into view, slowly, one at a time
  const slots = useRef<(HTMLDivElement | null)[]>([])
  useEffect(() => {
    const landed = new Set<number>()
    const queue: number[] = []
    let timer = 0
    const fly = (i: number) => {
      const el = slots.current[i]
      const from = dock.current?.getBoundingClientRect()
      if (!el) return
      el.style.opacity = '1'
      if (!from || reduce) return
      const to = el.getBoundingClientRect()
      const dx = from.left + from.width / 2 - (to.left + to.width / 2)
      const dy = from.top + from.height / 2 - (to.top + to.height / 2)
      const spin = ((i * 47) % 30) - 15
      el.animate(
        [
          { transform: `translate(${dx}px, ${dy}px) scale(0.06) rotate(${spin}deg)`, opacity: 0 },
          { transform: `translate(${dx * 0.4}px, ${dy * 0.4}px) scale(0.55) rotate(${spin * 0.4}deg)`, opacity: 1, offset: 0.45 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: FLIGHT_MS, easing: 'cubic-bezier(.16,.84,.3,1)' },
      )
    }
    const pump = () => {
      timer = 0
      const i = queue.shift()
      if (i === undefined) return
      fly(i)
      timer = window.setTimeout(pump, queue.length > 8 ? 90 : GAP_MS)
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries
          .filter((en) => en.isIntersecting)
          .map((en) => Number((en.target as HTMLElement).dataset.slot))
          .sort((a, b) => a - b)
          .forEach((i) => {
            if (landed.has(i)) return
            landed.add(i)
            io.unobserve(slots.current[i]!)
            queue.push(i)
            if (!timer) pump()
          })
      },
      { threshold: 0.15 },
    )
    slots.current.forEach((el) => el && io.observe(el))
    return () => {
      io.disconnect()
      clearTimeout(timer)
    }
  }, [reduce])

  // Escape closes an opened photo
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null)
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  }, [open])

  return (
    <>
      {/* the page's background: the throne hall, drifting a little with the cursor (or the phone's tilt) */}
      <ParallaxBackdrop />

      {/* the sphere: centred over the opening screen, docked top-right once you scroll */}
      <div ref={dock} className={cn('fixed inset-x-0 top-16 bottom-0 z-30 origin-center will-change-transform', docked && 'pointer-events-none')} aria-hidden>
        <div className={cn('h-full w-full', docked && 'pointer-events-auto')}>
          <Globe items={tiles} onOpen={(i) => (docked ? window.scrollTo({ top: 0, behavior: 'smooth' }) : setViewing(i % GALLERY.length))} />
        </div>
      </div>

      {/* the heading: scrolls away with the page */}
      <div ref={band} className="relative z-20 pt-16">
        <div className="container-x py-5 sm:py-6">
          <p className="text-[0.7rem] font-semibold tracking-[0.32em] text-amber-200 uppercase [text-shadow:0_1px_8px_rgba(0,0,0,.95)]">Moments of the realm</p>
          <h1 className="mt-1.5 font-display text-[clamp(2rem,4.6vw,3.6rem)] leading-none tracking-[0.06em] text-white uppercase [text-shadow:0_2px_18px_rgba(0,0,0,.95)]">Gallery</h1>
        </div>
      </div>

      <section className="relative isolate -mt-[184px] h-[100svh] min-h-[520px] overflow-hidden" aria-label="Photo sphere">
        <p ref={hint} className="pointer-events-none absolute inset-x-0 bottom-6 z-10 flex items-center justify-center gap-2 text-xs tracking-[0.18em] text-slate-200 uppercase [text-shadow:0_1px_6px_#000]">
          <Move3d className="size-4" aria-hidden /> Drag to spin · scroll to open it up
        </p>
      </section>

      {/* every photo gets a place; each drops out of the sphere when its place scrolls into view */}
      <section className="container-x pt-6 pb-24" aria-label="All photos">
        <LayoutGroup>
          <ul className="grid grid-flow-row-dense grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
            {GALLERY.map((g, i) => {
              const isOpen = open === g.id
              return (
                <motion.li key={g.id} layout transition={{ layout: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } }} className={cn(isOpen && 'col-span-full')}>
                  <div
                    ref={(el) => {
                      slots.current[i] = el
                    }}
                    data-slot={i}
                    style={{ opacity: 0 }}
                  >
                    <div className={cn('grid items-center gap-5', isOpen && 'md:grid-cols-[1.6fr_1fr] md:gap-10')}>
                      <motion.button
                        layout
                        type="button"
                        onClick={() => setOpen(isOpen ? null : g.id)}
                        aria-expanded={isOpen}
                        aria-label={isOpen ? `Close ${g.title}` : `Open ${g.title}`}
                        className="group relative block w-full overflow-hidden rounded-2xl focus-visible:outline-2 focus-visible:outline-gold-300"
                        transition={{ layout: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } }}
                      >
                        <img src={isOpen ? g.full : g.src} alt={g.caption} loading="lazy" decoding="async" className={cn('w-full object-cover transition duration-700 group-hover:scale-[1.03]', isOpen ? 'aspect-video' : 'aspect-[4/3]')} />
                        {isOpen && (
                          <span className="absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-ink-950/80 text-parchment-100">
                            <X className="size-4" aria-hidden />
                          </span>
                        )}
                      </motion.button>
                      <motion.div layout="position" className={cn('[text-shadow:0_1px_3px_rgba(0,0,0,.95),0_0_14px_rgba(0,0,0,.8)]', !isOpen && 'mt-3')}>
                        <p className="text-[0.6rem] font-semibold tracking-[0.26em] text-amber-200 uppercase">{g.chapter}</p>
                        <h3 className={cn('mt-1 font-display leading-tight tracking-[0.04em] text-white uppercase', isOpen ? 'text-3xl sm:text-4xl' : 'text-base sm:text-lg')}>{g.title}</h3>
                        <p className={cn('mt-1 text-slate-200', isOpen ? 'text-lg text-slate-100' : 'line-clamp-1 text-sm')}>{g.caption}</p>
                        <AnimatePresence>
                          {isOpen && (
                            <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.3, duration: 0.5 } }} exit={{ opacity: 0, transition: { duration: 0.15 } }} className="mt-5 max-w-prose leading-relaxed text-parchment-300">
                              {g.story}
                            </motion.p>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    </div>
                  </div>
                </motion.li>
              )
            })}
          </ul>
        </LayoutGroup>
      </section>

      <PhotoWindow index={viewing} onChange={setViewing} />
    </>
  )
}

/**
 * The photo window: a photo clicked on the sphere opens here, large, with its chapter, title,
 * caption and story. Close with the X, a click outside, or Escape; arrows (or the arrow keys)
 * step through the photos. On phones it rises from the bottom and the text scrolls under the photo.
 */
function PhotoWindow({ index, onChange }: { index: number | null; onChange: (i: number | null) => void }) {
  const panel = useRef<HTMLDivElement>(null)
  const change = useRef(onChange)
  useEffect(() => {
    change.current = onChange
  })
  const idx = useRef(index)
  useEffect(() => {
    idx.current = index
  })
  const isOpen = index !== null
  useEffect(() => {
    if (!isOpen) return
    const prev = document.activeElement as HTMLElement | null
    const n = GALLERY.length
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') change.current(null)
      else if (e.key === 'ArrowRight') change.current(((idx.current ?? 0) + 1) % n)
      else if (e.key === 'ArrowLeft') change.current(((idx.current ?? 0) - 1 + n) % n)
    }
    document.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const t = setTimeout(() => panel.current?.focus(), 50)
    return () => {
      clearTimeout(t)
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      prev?.focus()
    }
  }, [isOpen])

  const g: GalleryItem | null = index === null ? null : GALLERY[index]
  const step = (d: number) => index !== null && onChange((index + d + GALLERY.length) % GALLERY.length)
  const close = () => onChange(null)

  return createPortal(
    <AnimatePresence>
      {g && (
        <motion.div key="photo-window" className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          <div className="absolute inset-0 bg-black/80 backdrop-blur-[2px]" onClick={close} aria-hidden />
          <motion.div
            ref={panel}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={g.title}
            initial={{ y: 40, opacity: 0, scale: 0.97 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 30, opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex max-h-[92svh] w-full max-w-5xl flex-col overflow-hidden rounded-t-2xl border border-blood-700/45 bg-gradient-to-b from-ink-900 to-ink-950 shadow-[0_40px_120px_-30px_rgba(0,0,0,.9)] outline-none sm:rounded-2xl md:grid md:grid-cols-[1.6fr_1fr]"
          >
            <div className="relative shrink-0 bg-black">
              <AnimatePresence mode="wait" initial={false}>
                <motion.img
                  key={g.id}
                  src={g.full}
                  alt={g.caption}
                  decoding="async"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="aspect-video w-full object-cover md:h-full md:max-h-[80svh]"
                />
              </AnimatePresence>
              <button type="button" onClick={() => step(-1)} aria-label="Previous photo" className="absolute top-1/2 left-2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-ink-950/75 text-parchment-100 hover:bg-ink-950 focus-visible:outline-2 focus-visible:outline-gold-300">
                <ChevronLeft className="size-5" aria-hidden />
              </button>
              <button type="button" onClick={() => step(1)} aria-label="Next photo" className="absolute top-1/2 right-2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-ink-950/75 text-parchment-100 hover:bg-ink-950 focus-visible:outline-2 focus-visible:outline-gold-300">
                <ChevronRight className="size-5" aria-hidden />
              </button>
            </div>
            <div className="min-h-0 overflow-y-auto p-5 sm:p-7">
              <p className="text-[0.7rem] font-semibold tracking-[0.32em] text-gold-300 uppercase">{g.chapter}</p>
              <h2 className="mt-2 font-display text-2xl leading-tight tracking-[0.05em] text-white uppercase sm:text-3xl">{g.title}</h2>
              <p className="mt-2 text-slate-200">{g.caption}</p>
              <p className="mt-4 leading-relaxed text-parchment-300">{g.story}</p>
              <p className="mt-6 text-xs tracking-[0.18em] text-slate-400 uppercase">
                {index! + 1} / {GALLERY.length}
              </p>
            </div>
            <button type="button" onClick={close} aria-label="Close" className="absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-ink-950/80 text-parchment-200 hover:text-parchment-50 focus-visible:outline-2 focus-visible:outline-gold-300">
              <X className="size-4" aria-hidden />
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

/**
 * The gallery's background: the throne hall. It shifts a little against the cursor (or the phone's
 * tilt, or a slow drift on touch screens), under a dark veil so the sphere and the photo titles
 * stay readable. Phones get a portrait crop centred on the throne.
 * One transform on one image per frame, and only while it is still moving.
 */
function ParallaxBackdrop() {
  const hall = useRef<HTMLImageElement>(null)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let tx = 0
    let ty = 0
    let cx = 0
    let cy = 0
    let raf = 0
    let tilt = false
    const fine = window.matchMedia('(pointer: fine)').matches
    const tick = (t: number) => {
      raf = 0
      if (!fine && !tilt) {
        // touch screens without tilt data: a slow, gentle drift
        tx = Math.sin(t / 4200) * 0.7
        ty = Math.cos(t / 5300) * 0.5
      }
      cx += (tx - cx) * 0.06
      cy += (ty - cy) * 0.06
      if (hall.current) hall.current.style.transform = `translate3d(${(-cx * 18).toFixed(2)}px, ${(-cy * 12).toFixed(2)}px, 0)`
      if (!fine || Math.abs(tx - cx) + Math.abs(ty - cy) > 0.002) raf = requestAnimationFrame(tick)
    }
    const go = () => {
      if (!raf) raf = requestAnimationFrame(tick)
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      tx = (e.clientX / window.innerWidth - 0.5) * 2
      ty = (e.clientY / window.innerHeight - 0.5) * 2
      go()
    }
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return
      tilt = true
      tx = Math.max(-1, Math.min(1, e.gamma / 25))
      ty = Math.max(-1, Math.min(1, (e.beta - 45) / 25))
      go()
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('deviceorientation', onTilt, { passive: true })
    go()
    const onVis = () => (document.hidden ? cancelAnimationFrame(raf) : ((raf = 0), go()))
    document.addEventListener('visibilitychange', onVis)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('deviceorientation', onTilt)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#07080b]" aria-hidden>
      {/* a touch larger than the screen, so the drift never shows an edge */}
      <picture>
        <source media="(max-width: 767px) and (orientation: portrait)" srcSet={IMG.gallery.hallPhone} />
        <source srcSet={`${IMG.gallery.hall1920} 1920w, ${IMG.gallery.hall} 2560w`} sizes="106vw" />
        <img ref={hall} src={IMG.gallery.hall} alt="" decoding="async" fetchPriority="high" className="absolute -inset-[3%] h-[106%] w-[106%] max-w-none object-cover object-[35%_center] will-change-transform" />
      </picture>
      {/* the veil: darker at the edges and under the heading, lighter around the sphere in the middle */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_55%,rgba(5,6,9,.25)_0%,rgba(5,6,9,.55)_60%,rgba(5,6,9,.85)_100%)]" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/60" />
    </div>
  )
}
