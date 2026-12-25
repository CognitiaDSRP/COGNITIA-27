import { useEffect, useRef } from 'react'
import { cn } from '../../utils/format'

/** Hanging pennant banner in a house's colours. */
export function Banner({ colors, label, className }: { colors: [string, string]; label?: string; className?: string }) {
  return (
    <svg viewBox="0 0 80 160" className={cn('drop-shadow-xl', className)} role={label ? 'img' : undefined} aria-label={label} aria-hidden={!label}>
      <rect x="0" y="0" width="80" height="6" rx="3" fill="#8a6a25" />
      <path d="M6 6h68v130l-34-22-34 22Z" fill={colors[1]} stroke={colors[0]} strokeWidth="3" />
      <path d="M14 14h52v108l-26-17-26 17Z" fill="none" stroke={colors[0]} strokeOpacity=".5" />
      <path d="M40 40 52 60 40 80 28 60Z" fill={colors[0]} />
    </svg>
  )
}

/**
 * Drifting embers on a canvas. Respects reduced-motion.
 * Each ember is drawn from one pre-rendered glow sprite (a canvas shadowBlur per particle per frame
 * is what made this stutter on phones); the pixel ratio is capped at 2 and the loop pauses while
 * the tab is hidden.
 */
export function Embers({ density = 40, className }: { density?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = canvas.getContext('2d')!
    const dpr = Math.min(devicePixelRatio || 1, 2)
    // the glow (orange halo, as the old shadowBlur 12) around a white-hot core, drawn once
    const S = 64
    const sprite = document.createElement('canvas')
    sprite.width = sprite.height = S
    const sc = sprite.getContext('2d')!
    const g = sc.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2)
    g.addColorStop(0, 'rgba(255,230,170,1)')
    g.addColorStop(0.12, 'rgba(255,200,90,1)')
    g.addColorStop(0.22, 'rgba(240,106,29,.75)')
    g.addColorStop(0.55, 'rgba(240,106,29,.18)')
    g.addColorStop(1, 'rgba(240,106,29,0)')
    sc.fillStyle = g
    sc.fillRect(0, 0, S, S)
    let raf = 0
    let w = 0
    let h = 0
    const resize = () => {
      w = canvas.width = canvas.offsetWidth * dpr
      h = canvas.height = canvas.offsetHeight * dpr
    }
    resize()
    window.addEventListener('resize', resize)
    const parts = Array.from({ length: density }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: (Math.random() * 1.8 + 0.6) * dpr,
      vy: -(Math.random() * 0.6 + 0.2) * dpr,
      vx: (Math.random() - 0.5) * 0.3 * dpr,
      life: Math.random(),
    }))
    const tick = () => {
      ctx.clearRect(0, 0, w, h)
      for (const p of parts) {
        p.x += p.vx + Math.sin(p.y / 60) * 0.2
        p.y += p.vy
        p.life += 0.004
        if (p.y < -10 || p.life > 1) {
          p.y = h + 10
          p.x = Math.random() * w
          p.life = 0
        }
        const a = Math.sin(p.life * Math.PI)
        // sprite core is about a fifth of its size; the halo reaches about 12px like the old blur
        const d = p.r * 2 + 24 * dpr
        ctx.globalAlpha = a * 0.85
        ctx.drawImage(sprite, p.x - d / 2, p.y - d / 2, d, d)
      }
      ctx.globalAlpha = 1
      raf = document.hidden ? 0 : requestAnimationFrame(tick)
    }
    const onVis = () => {
      if (!document.hidden && !raf) raf = requestAnimationFrame(tick)
    }
    document.addEventListener('visibilitychange', onVis)
    tick()
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [density])

  return <canvas ref={ref} className={cn('pointer-events-none absolute inset-0 h-full w-full', className)} aria-hidden />
}

/** Ornamental section divider. */
export function Divider({ className }: { className?: string }) {
  return (
    <div className={cn('divider', className)} aria-hidden>
      <svg viewBox="0 0 24 24" className="size-4">
        <path d="M12 2 15 12 12 22 9 12Z" fill="currentColor" />
      </svg>
    </div>
  )
}

