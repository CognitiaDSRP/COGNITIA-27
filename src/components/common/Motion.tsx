import { useEffect, useRef, useState } from 'react'
import { animate, motion, useInView, useMotionValue, useReducedMotion, useScroll, useSpring } from 'framer-motion'
import { cn } from '../../utils/format'

/* Site-wide motion pieces, in the spirit of the big techfest sites: a cursor glow that
   follows the pointer, a scroll progress line, magnetic buttons, tilt-on-hover cards,
   scrambled-in headings, count-up numbers and an endless ticker. All respect reduced motion. */

const finePointer = () => typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches

/** A soft crimson light that trails the mouse, plus a small ring that grows over links/buttons. */
export function CursorGlow() {
  const reduce = useReducedMotion()
  const x = useMotionValue(-400)
  const y = useMotionValue(-400)
  const sx = useSpring(x, { stiffness: 140, damping: 22, mass: 0.6 })
  const sy = useSpring(y, { stiffness: 140, damping: 22, mass: 0.6 })
  const rx = useSpring(x, { stiffness: 600, damping: 40 })
  const ry = useSpring(y, { stiffness: 600, damping: 40 })
  const [hot, setHot] = useState(false)
  const [on, setOn] = useState(false)

  useEffect(() => {
    if (reduce || !finePointer()) return
    setOn(true)
    const move = (e: PointerEvent) => {
      x.set(e.clientX)
      y.set(e.clientY)
      const t = e.target as Element | null
      setHot(!!t?.closest('a, button, [role=tab], [role=radio], summary, input, select, textarea'))
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [reduce, x, y])

  if (!on) return null
  return (
    <>
      <motion.div
        aria-hidden
        className="pointer-events-none fixed top-0 left-0 z-[1] size-[440px] -translate-x-1/2 -translate-y-1/2 rounded-full will-change-transform"
        style={{ x: sx, y: sy, background: 'radial-gradient(circle, rgb(214 18 31 / .10), transparent 62%)' }}
      />
      <motion.div
        aria-hidden
        className="pointer-events-none fixed top-0 left-0 z-[95] -translate-x-1/2 -translate-y-1/2 rounded-full border border-blood-400/70"
        style={{ x: rx, y: ry }}
        animate={{ width: hot ? 44 : 18, height: hot ? 44 : 18, opacity: hot ? 0.9 : 0.5, backgroundColor: hot ? 'rgba(214,18,31,.12)' : 'rgba(0,0,0,0)' }}
        transition={{ type: 'spring', stiffness: 400, damping: 28 }}
      />
    </>
  )
}

/** Thin crimson line at the top of the viewport showing how far down the page you are. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 30, restDelta: 0.001 })
  return <motion.div aria-hidden className="fixed inset-x-0 top-0 z-[60] h-[2px] origin-left bg-gradient-to-r from-blood-700 via-blood-500 to-parchment-50" style={{ scaleX }} />
}

/** A number that counts up from zero when it scrolls into view. */
export function CountUp({ to, suffix = '', className, duration = 1.6 }: { to: number; suffix?: string; className?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '-40px' })
  const reduce = useReducedMotion()
  const [n, setN] = useState(reduce ? to : 0)
  useEffect(() => {
    if (!inView || reduce) return
    const c = animate(0, to, { duration, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => setN(Math.round(v)) })
    return () => c.stop()
  }, [inView, reduce, to, duration])
  return (
    <span ref={ref} className={cn('tabular-nums', className)}>
      {n.toLocaleString('en-IN')}
      {suffix}
    </span>
  )
}

