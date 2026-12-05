import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { IMG } from '../../config/images'

/** Seconds from mount until the sword hits the emblem. Other hero elements wait for this. */
export const IMPACT_AT = 1.5
const FALL = 0.62

/** Where the cut-out sword sits inside the full emblem (percent of the emblem box). */
const SWORD_BOX = { left: 57.15, top: 17.823, width: 15.949 }
/** Point on the emblem where the blade strikes, used as the shockwave origin. */
const STRIKE = { x: 65.1, y: 46 }
/** The emblem box is 1881 x 836, so in a 100-wide SVG it is 44.44 tall. */
const VB_H = 44.44

export const IMPACT_EVENT = 'cognitia:impact'
export type ImpactDetail = { x: number; y: number; soft?: boolean }

/** Jagged cracks of light from the strike point: [angle in degrees, length in viewBox units]. */
const CRACKS: [number, number][] = [
  [-165, 22],
  [-125, 13],
  [-40, 16],
  [8, 26],
  [155, 19],
  [196, 15],
  [62, 10],
  [118, 11],
]
function crackPath(deg: number, len: number, seed: number) {
  const r = (deg * Math.PI) / 180
  const cx = STRIKE.x
  const cy = (STRIKE.y / 100) * VB_H
  let d = ''
  for (let k = 0; k <= 4; k++) {
    const t = k / 4
    const jitter = k === 0 || k === 4 ? 0 : (((seed * 13 + k * 7) % 9) - 4) * 0.5
    const x = cx + Math.cos(r) * len * t - Math.sin(r) * jitter
    const y = cy + (Math.sin(r) * len * t + Math.cos(r) * jitter) * 0.5
    d += `${k ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)} `
  }
  return d
}

/**
 * The official Cognitia emblem, introduced by its sword:
 * 1. the stage holds its breath: it darkens and a glint flares high above,
 * 2. the blade drops with a burning trail,
 * 3. impact: a white flash, a crescent slash, cracks of light, a fountain of sparks; the emblem
 *    slams into place with a recoil, and the shockwave and screen-shake roll outward,
 * 4. a gold sheen sweeps across the emblem and it settles into a slow ember glow.
 */
/** Decode the emblem and sword ahead of time, so the impact never waits on image decoding. */
export function preloadEmblem() {
  for (const src of [IMG.brand.emblem, IMG.brand.swordLayer]) {
    const im = new Image()
    im.src = src
    im.decode?.().catch(() => {})
  }
}

/** `soft`: the same strike, eased: a gentle flash, fewer sparks, a light shake and a slower settle. */
export function EmblemIntro({ className, play = true, soft = false }: { className?: string; play?: boolean; soft?: boolean }) {
  const reduce = useReducedMotion()
  const box = useRef<HTMLDivElement>(null)
  const [landed, setLanded] = useState(!!reduce)

  useEffect(() => {
    if (reduce || !play || landed) return
    const t = setTimeout(() => {
      setLanded(true)
      const r = box.current?.getBoundingClientRect()
      if (r) {
        const detail: ImpactDetail = { x: r.left + (r.width * STRIKE.x) / 100, y: r.top + (r.height * STRIKE.y) / 100, soft }
        window.dispatchEvent(new CustomEvent(IMPACT_EVENT, { detail }))
      }
    }, IMPACT_AT * 1000)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce, play])

  const falling = !reduce && play && !landed

  return (
    <div ref={box} className={className} style={{ position: 'relative', aspectRatio: '1881 / 836' }}>
      {/* anticipation: a glint where the blade will come from */}
      {falling && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute -translate-1/2"
          style={{ left: `${STRIKE.x}%`, top: '-34%' }}
          initial={{ opacity: 0, scale: 0.2, rotate: 0 }}
          animate={{ opacity: [0, 1, 0], scale: [0.2, 1.5, 0.5], rotate: 90 }}
          transition={{ duration: 0.75, delay: 0.15 }}
        >
          <svg viewBox="0 0 40 40" className="size-14 text-amber-100 drop-shadow-[0_0_14px_rgba(255,220,150,1)]">
            <path d="M20 0 22.5 17.5 40 20 22.5 22.5 20 40 17.5 22.5 0 20 17.5 17.5Z" fill="currentColor" />
          </svg>
        </motion.span>
      )}

      {/* ember glow that lives behind the emblem once it has landed */}
      {landed && !reduce && (
        <motion.div
          aria-hidden
          className="will-change-transform pointer-events-none absolute -inset-[18%] -z-10 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(214,18,31,.4),rgba(130,10,22,.12)_45%,transparent_70%)]"
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: [0, 1, 0.6, 0.9], scale: [0.6, 1.06, 1, 1.03] }}
          transition={{ duration: 5, times: [0, 0.1, 0.55, 1], repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }}
        />
      )}

      {/* the emblem: slammed into place by the impact, with a little recoil */}
      <motion.img
        src={IMG.brand.emblem}
        alt="Cognitia"
        className="absolute inset-0 h-full w-full object-contain will-change-transform"
        initial={reduce ? false : { opacity: 0.004, scale: soft ? 1.16 : 1.35, filter: soft ? 'blur(6px)' : 'blur(0px)' }}
        animate={
          landed
            ? soft
              ? { opacity: [0.004, 1, 1, 1], scale: [1.16, 0.975, 1.008, 1], filter: ['blur(6px)', 'blur(0px)', 'blur(0px)', 'blur(0px)'] }
              : { opacity: [0.004, 1, 1, 1], scale: [1.35, 0.94, 1.02, 1] }
            : { opacity: 0.004 }
        }
        transition={{ duration: soft ? 1.4 : 0.9, times: [0, 0.35, 0.7, 1], ease: [0.16, 1, 0.3, 1] }}
      />

      {/* a star glint that flares on the sword every few seconds once the emblem has landed */}
      {landed && !reduce && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute -translate-1/2 will-change-transform"
          style={{ left: `${STRIKE.x}%`, top: '25%' }}
          initial={{ opacity: 0, scale: 0, rotate: 0 }}
          animate={{ opacity: [0, 1, 0, 0], scale: [0, 1.1, 0, 0], rotate: [0, 90, 120, 120] }}
          transition={{ duration: 4, times: [0, 0.08, 0.18, 1], delay: 1.2, repeat: Infinity }}
        >
          <svg viewBox="0 0 40 40" className="size-10 text-amber-50">
            <path d="M20 0 22 18 40 20 22 22 20 40 18 22 0 20 18 18Z" fill="currentColor" />
          </svg>
        </motion.span>
      )}

      {/* the sword, falling with a burning trail */}
      <AnimatePresence>
        {falling && (
          <motion.div
            key="sword"
            aria-hidden
            className="pointer-events-none absolute"
            style={{ left: `${SWORD_BOX.left}%`, top: `${SWORD_BOX.top}%`, width: `${SWORD_BOX.width}%`, transformOrigin: '50% 100%' }}
            initial={{ y: '-90vh', scaleY: 1.3, opacity: 0 }}
            animate={{ y: 0, scaleY: 1, opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            transition={{ delay: IMPACT_AT - FALL, duration: FALL, ease: [0.5, 0, 0.9, 0.35], opacity: { delay: IMPACT_AT - FALL, duration: 0.12 } }}
          >
            <span className="absolute bottom-[55%] left-1/2 h-[260%] w-[60%] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_50%_100%_at_50%_100%,rgba(253,230,138,.85),rgba(214,18,31,.45)_45%,transparent_75%)]" />
            <span className="absolute bottom-[55%] left-1/2 h-[200%] w-[10%] -translate-x-1/2 rounded-full bg-gradient-to-t from-white via-amber-100/70 to-transparent" />
            <img src={IMG.brand.swordLayer} alt="" className="relative h-auto w-full drop-shadow-[0_0_28px_rgba(255,200,90,.85)]" />
          </motion.div>
        )}
      </AnimatePresence>

      {landed && !reduce && (
        <>
          {/* full-screen white flash */}
          <motion.div aria-hidden className="will-change-transform pointer-events-none fixed inset-0 z-50 bg-[radial-gradient(circle_at_center,rgba(255,250,235,.9),rgba(255,200,150,.35)_45%,transparent_75%)]" initial={{ opacity: soft ? 0.3 : 0.9 }} animate={{ opacity: 0 }} transition={{ duration: soft ? 0.7 : 0.32, ease: 'easeOut' }} />

          <svg aria-hidden viewBox={`0 0 100 ${VB_H}`} className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
            <defs>
              <linearGradient id="cog-slash" x1="0" x2="1">
                <stop offset="0" stopColor="#fff" stopOpacity="0" />
                <stop offset=".45" stopColor="#fff" />
                <stop offset=".72" stopColor="#ff5a3c" />
                <stop offset="1" stopColor="#ff2b3b" stopOpacity="0" />
              </linearGradient>
            </defs>
            {/* crescent slash across the emblem: a soft wide stroke for glow, a crisp one on top */}
            <motion.path
              d="M-10 40 Q 48 -8 112 12"
              fill="none"
              stroke="rgba(255,70,50,.35)"
              strokeWidth="6"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 1 }}
              animate={{ pathLength: 1, opacity: [1, 1, 0] }}
              transition={{ pathLength: { duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }, opacity: { duration: 0.8, times: [0, 0.6, 1] } }}
            />
            <motion.path
              d="M-10 40 Q 48 -8 112 12"
              fill="none"
              stroke="url(#cog-slash)"
              strokeWidth="2.2"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 1 }}
              animate={{ pathLength: 1, opacity: [1, 1, 0] }}
              transition={{ pathLength: { duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }, opacity: { duration: 0.8, times: [0, 0.6, 1] } }}
            />
            {/* cracks of light running out from the strike point */}
            {CRACKS.map(([deg, len], i) => (
              <motion.path
                key={i}
                d={crackPath(deg, len, i)}
                fill="none"
                stroke="#ffd9a0"
                strokeWidth="0.55"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 1 }}
                animate={{ pathLength: 1, opacity: [1, 1, 0] }}
                transition={{ pathLength: { duration: 0.35, delay: 0.03 * i }, opacity: { duration: 1.2, times: [0, 0.5, 1] } }}
              />
            ))}
          </svg>

          {/* hot core at the point of impact */}
          <motion.span
            aria-hidden
            className="will-change-transform pointer-events-none absolute size-40 -translate-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,250,230,1),rgba(255,170,60,.6)_32%,rgba(214,18,31,.25)_55%,transparent_70%)]"
            style={{ left: `${STRIKE.x}%`, top: `${STRIKE.y}%` }}
            initial={{ scale: 0.2, opacity: 1 }}
            animate={{ scale: 5, opacity: 0 }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
          />

          {/* a fountain of sparks that arc up and fall */}
          {Array.from({ length: soft ? 14 : 26 }, (_, i) => {
            const angle = -Math.PI / 2 + ((i / 25) * 2 - 1) * Math.PI * 0.85
            const speed = 90 + ((i * 37) % 9) * 22
            const vx = Math.cos(angle) * speed
            const vy = Math.sin(angle) * speed
            return (
              <motion.span
                key={i}
                aria-hidden
                className={
                  i % 5 === 0
                    ? 'pointer-events-none absolute h-1 w-3 rounded-full bg-white shadow-[0_0_10px_rgba(255,230,180,1)]'
                    : 'pointer-events-none absolute size-1.5 rounded-full bg-amber-200'
                }
                style={{ left: `${STRIKE.x}%`, top: `${STRIKE.y}%`, rotate: `${(angle * 180) / Math.PI}deg` }}
                initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                animate={{ x: [0, vx * 0.6, vx], y: [0, vy * 0.6, vy + 140], opacity: [1, 1, 0], scale: [1, 1, 0.4] }}
                transition={{ duration: 0.9 + (i % 4) * 0.18, ease: 'easeOut', times: [0, 0.45, 1] }}
              />
            )
          })}
        </>
      )}
    </div>
  )
}

/**
 * Listens for the sword impact and, on the given element, plays a screen shake
 * and a rippling distortion; also renders shockwave rings from the strike point.
 */
export function useShockwave(target: React.RefObject<HTMLElement | null>) {
  const [rings, setRings] = useState<(ImpactDetail & { id: number }) | null>(null)

  useEffect(() => {
    const onImpact = (e: Event) => {
      const detail = (e as CustomEvent<ImpactDetail>).detail
      setRings({ ...detail, id: Date.now() })
      const el = target.current
      if (!el) return
      // a soft impact is a single gentle push and settle; the full one a short shake
      const k = detail.soft ? 0.3 : 1
      el.animate(
        [
          { transform: 'translate(0,0)' },
          { transform: `translate(${-14 * k}px, ${11 * k}px) scale(${1 + 0.012 * k})` },
          { transform: `translate(${12 * k}px, ${-8 * k}px)` },
          { transform: `translate(${-6 * k}px, ${4 * k}px)` },
          { transform: `translate(${4 * k}px, ${-2 * k}px)` },
          { transform: 'translate(0,0)' },
        ],
        { duration: detail.soft ? 900 : 520, easing: 'cubic-bezier(.2,.8,.2,1)' },
      )
      // (the old SVG displacement ripple over the whole screen stalled rendering; the rings and shake carry the impact)
    }
    window.addEventListener(IMPACT_EVENT, onImpact)
    return () => window.removeEventListener(IMPACT_EVENT, onImpact)
  }, [target])

  return rings
}

/** The SVG filter used for the ripple, plus the expanding rings overlay. */
export function ShockwaveLayer({ rings }: { rings: (ImpactDetail & { id: number }) | null }) {
  return (
    <>
      <svg width="0" height="0" className="absolute" aria-hidden>
        <filter id="shockwave" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="turbulence" baseFrequency="0.006 0.018" numOctaves="2" seed="4" result="noise" />
          <feDisplacementMap id="shockwave-map" in="SourceGraphic" in2="noise" scale="0" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <AnimatePresence>
        {rings && (
          <div key={rings.id} className="pointer-events-none fixed inset-0 z-40 overflow-hidden" aria-hidden>
            {[0, 0.12, 0.26].map((d, i) => (
              <motion.span
                key={i}
                className="will-change-transform absolute rounded-full border-2"
                style={{
                  left: rings.x,
                  top: rings.y,
                  width: '100vmax',
                  height: '100vmax',
                  marginLeft: '-50vmax',
                  marginTop: '-50vmax',
                  borderColor: i === 1 ? `rgba(255,200,120,${rings.soft ? 0.45 : 0.75})` : `rgba(230,70,72,${rings.soft ? 0.5 : 0.85})`,
                  background: 'radial-gradient(circle, transparent 66%, rgba(214,18,31,.16) 70.5%, transparent 71%)',
                }}
                initial={{ scale: 0.02, opacity: 1 }}
                animate={{ scale: 2.8, opacity: 0 }}
                transition={{ duration: rings.soft ? 1.8 : 1.3, delay: d, ease: [0.2, 0.7, 0.3, 1] }}
              />
            ))}
          </div>
        )}
      </AnimatePresence>
    </>
  )
}
