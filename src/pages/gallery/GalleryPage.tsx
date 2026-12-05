import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'framer-motion'
import { Move3d, X } from 'lucide-react'
import { GALLERY } from '../../data/gallery'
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
      {/* the page's background: the clouds drift in depth with the cursor (or the phone's tilt); the dragon holds still */}
      <ParallaxBackdrop />

      {/* the sphere: centred over the opening screen, docked top-right once you scroll */}
      <div ref={dock} className={cn('fixed inset-x-0 top-16 bottom-0 z-30 origin-center will-change-transform', docked && 'pointer-events-none')} aria-hidden>
        <div className={cn('h-full w-full', docked && 'pointer-events-auto')}>
          <Globe items={tiles} onOpen={(i) => (docked ? window.scrollTo({ top: 0, behavior: 'smooth' }) : setOpen(tiles[i].id))} />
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
    </>
  )
}

/**
 * The gallery's background in two layers: the clouds (with the dragon painted out of them) and the
 * dragon cut out on its own. The clouds shift a little against the cursor (or the phone's tilt, or a
 * slow drift on touch screens), the dragon stays put, and the difference reads as depth.
 * One transform on one image per frame, and only while it is still moving.
 */
function ParallaxBackdrop() {
  const clouds = useRef<HTMLImageElement>(null)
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
      if (clouds.current) clouds.current.style.transform = `translate3d(${(-cx * 18).toFixed(2)}px, ${(-cy * 12).toFixed(2)}px, 0)`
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
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#0b0d12]" aria-hidden>
      {/* cover the screen at the picture's 16:9 shape, a touch larger so the drift never shows an edge */}
      <div className="absolute top-1/2 left-1/2" style={{ width: 'max(100vw, 177.78vh)', height: 'max(100vh, 56.25vw)', transform: 'translate(-50%, -50%) scale(1.06)' }}>
        <img ref={clouds} src={IMG.gallery.backdrop} alt="" decoding="async" className="absolute inset-0 h-full w-full object-cover will-change-transform" />
        <img src={IMG.gallery.dragon} alt="" decoding="async" className="absolute" style={{ left: '56.39%', top: '18.13%', width: '27.19%' }} />
      </div>
    </div>
  )
}
