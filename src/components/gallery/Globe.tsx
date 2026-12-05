import { useEffect, useMemo, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import type { GalleryItem } from '../../data/gallery'

/** How long the build takes, in seconds: photos arrive one by one, form a half dome, then the full sphere. */
export const BUILD_SECONDS = 5
/** share of the build spent on the upper half (the dome); the lower half fills in faster after it */
const DOME_SHARE = 0.62
/** looking up slightly, so the top half stands as a dome */
const TILT = -14

/**
 * A sphere of photos in plain CSS 3D (no WebGL), built to stay smooth on low-end phones.
 *
 * Build: each photo pops up at the centre, facing you, then flies out to its place on the sphere.
 * The upper half goes first, so for a moment it stands as a half dome (an arch, seen from the
 * front); then the lower half closes it into a full sphere, which starts to turn.
 *
 * Cost: the flights are CSS keyframes (compositor only). After the build, one requestAnimationFrame
 * loop writes a single transform on the sphere and an opacity per tile for depth: no filters, no
 * blur, no React re-renders. Dragging throws it; scrolling the page nudges it too.
 */
export function Globe({ items, onOpen }: { items: GalleryItem[]; onOpen: (i: number) => void }) {
  const reduce = useReducedMotion()
  const stage = useRef<HTMLDivElement>(null)
  const ball = useRef<HTMLDivElement>(null)
  const shades = useRef<(HTMLImageElement | null)[]>([])
  const tiles = useRef<(HTMLButtonElement | null)[]>([])
  const [radius, setRadius] = useState(0)
  const [built, setBuilt] = useState(!!reduce)

  // evenly spread points (Fibonacci sphere), top to bottom: lon/lat in degrees and the unit vector
  const points = useMemo(() => {
    const n = items.length
    const golden = Math.PI * (3 - Math.sqrt(5))
    return items.map((_, i) => {
      const y = 1 - ((i + 0.5) / n) * 2
      const r = Math.sqrt(1 - y * y)
      const t = golden * i
      const x = Math.cos(t) * r
      const z = Math.sin(t) * r
      return { lon: (Math.atan2(x, z) * 180) / Math.PI, lat: (Math.asin(y) * 180) / Math.PI, v: [x, y, z] as const }
    })
  }, [items])

  // arrival order and delay: upper half (front first, so the arch reads at once), then lower half
  const delays = useMemo(() => {
    const total = BUILD_SECONDS * 0.82 // leave time for the last flights to land
    // rotateX(-lat) puts positive latitudes below the centre on screen, so the visual top half is v[1] < 0
    const upper = points.map((p, i) => ({ i, p })).filter((o) => o.p.v[1] < 0)
    const lower = points.map((p, i) => ({ i, p })).filter((o) => o.p.v[1] >= 0)
    const byFront = (a: { p: (typeof points)[0] }, b: { p: (typeof points)[0] }) => b.p.v[2] - a.p.v[2]
    upper.sort(byFront)
    lower.sort(byFront)
    const d: number[] = []
    const domeT = total * DOME_SHARE
    upper.forEach((o, k) => (d[o.i] = (k / Math.max(1, upper.length)) * domeT))
    lower.forEach((o, k) => (d[o.i] = domeT + 0.25 + (k / Math.max(1, lower.length)) * (total - domeT - 0.25)))
    return d
  }, [points])

  useEffect(() => {
    const fit = () => {
      const el = stage.current
      if (!el) return
      setRadius(Math.round(Math.max(130, Math.min(el.clientWidth * (el.clientWidth < 640 ? 0.44 : 0.4), el.clientHeight * 0.43, 470))))
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])

  const SPIN = reduce ? 0 : 0.12 // degrees per frame at rest
  const rot = useRef({ x: TILT, y: 0, vx: 0, vy: 0 })
  const drag = useRef<{ px: number; py: number; moved: number } | null>(null)

  // the build: Web Animations on transform and opacity only (run by the compositor). It ends
  // after BUILD_SECONDS; from then on the loop below owns the tiles' shading.
  useEffect(() => {
    if (built || !radius) return
    const anims = points.map((p, i) => {
      const el = tiles.current[i]
      if (!el) return null
      // centre pose: facing the viewer (undo the dome tilt), just in front of the sphere's middle
      const centre = (s: number) => `rotateY(0deg) rotateX(${-TILT}deg) translateZ(${radius * 0.9 + i * 0.6}px) scale(${s})`
      const final = `rotateY(${p.lon}deg) rotateX(${-p.lat}deg) translateZ(${radius}px) scale(1)`
      return el.animate(
        [
          { transform: centre(0), opacity: 0 },
          { transform: centre(1.25), opacity: 1, offset: 0.18 },
          { transform: centre(1.25), opacity: 1, offset: 0.38 },
          { transform: final, opacity: 1 },
        ],
        { duration: 900, delay: delays[i] * 1000, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' },
      )
    })
    const t = setTimeout(() => setBuilt(true), BUILD_SECONDS * 1000)
    return () => {
      clearTimeout(t)
      anims.forEach((a) => a?.cancel())
    }
  }, [built, radius, points, delays])

  useEffect(() => {
    if (!built || !radius) return
    let raf = 0
    let lastScroll = window.scrollY
    const onScroll = () => {
      // scrolling gives the sphere a push in the direction of travel
      const d = window.scrollY - lastScroll
      lastScroll = window.scrollY
      rot.current.vy += Math.max(-3, Math.min(3, d * 0.04))
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    const start = performance.now()
    const tick = () => {
      // shade in gently over the first 0.8 s instead of snapping the far side dark
      const k = Math.min(1, (performance.now() - start) / 800)
      const r = rot.current
      if (!drag.current) {
        r.vx *= 0.92
        r.vy = r.vy * 0.95 + SPIN * 0.05 // ease back to the resting spin
        r.x += r.vx
        r.y += r.vy
        r.x += (TILT - r.x) * 0.02
      }
      if (ball.current) ball.current.style.transform = `rotateX(${r.x}deg) rotateY(${r.y}deg)`
      // depth after rotateX(rx) rotateY(ry): z toward the viewer, used for a cheap opacity shade
      const ay = (r.y * Math.PI) / 180
      const ax = (r.x * Math.PI) / 180
      const sy = Math.sin(ay)
      const cy = Math.cos(ay)
      const sx = Math.sin(ax)
      const cx = Math.cos(ax)
      for (let i = 0; i < points.length; i++) {
        const el = shades.current[i]
        if (!el) continue
        const [x, y, z] = points[i].v
        const z1 = -x * sy + z * cy
        const zf = -y * sx + z1 * cx
        el.style.opacity = (1 - k * (1 - (0.18 + ((zf + 1) / 2) * 0.82))).toFixed(2)
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
    }
  }, [built, radius, points, SPIN])

  const w = Math.round(radius * 0.3)
  const h = Math.round(w * 1.3) // portrait tiles

  return (
    <div
      ref={stage}
      className="relative h-full w-full cursor-grab touch-pan-y select-none active:cursor-grabbing"
      style={{ perspective: `${Math.max(radius, 1) * 3.2}px` }}
      onPointerDown={(e) => {
        if (!built) return
        drag.current = { px: e.clientX, py: e.clientY, moved: 0 }
        ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        const d = drag.current
        if (!d) return
        const dx = e.clientX - d.px
        const dy = e.clientY - d.py
        d.px = e.clientX
        d.py = e.clientY
        d.moved += Math.abs(dx) + Math.abs(dy)
        const r = rot.current
        r.y += dx * 0.25
        r.x = Math.max(-55, Math.min(55, r.x - dy * 0.25))
        r.vy = dx * 0.25
        r.vx = -dy * 0.25
      }}
      onPointerUp={(e) => {
        const d = drag.current
        drag.current = null
        if (d && d.moved < 6) {
          const el = document.elementsFromPoint(e.clientX, e.clientY).find((n) => (n as HTMLElement).dataset?.tile) as HTMLElement | undefined
          if (el) onOpen(Number(el.dataset.tile))
        }
      }}
      onPointerCancel={() => (drag.current = null)}
    >
      {radius > 0 && (
        <div className="absolute top-1/2 left-1/2 [transform-style:preserve-3d]" style={{ transform: `translateZ(${-radius}px)` }}>
          <div ref={ball} className="[transform-style:preserve-3d] will-change-transform" style={{ transform: `rotateX(${TILT}deg) rotateY(0deg)` }}>
            {items.map((it, i) => {
              const p = points[i]
              const final = `rotateY(${p.lon}deg) rotateX(${-p.lat}deg) translateZ(${radius}px) scale(1)`
              return (
                <button
                  key={`${it.id}-${i}`}
                  ref={(el) => {
                    tiles.current[i] = el
                  }}
                  data-tile={i}
                  type="button"
                  tabIndex={-1}
                  aria-hidden
                  className="absolute overflow-hidden rounded-[10px] bg-ink-950 ring-1 ring-white/15"
                  style={{ width: w, height: h, left: -w / 2, top: -h / 2, transform: final }}
                >
                  <img
                    ref={(el) => {
                      shades.current[i] = el
                    }}
                    src={it.src}
                    alt=""
                    draggable={false}
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
