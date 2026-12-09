import { useEffect, useRef } from 'react'
import LOGO from '../../data/logo-points.json'

/**
 * The official Cognitia logo built from thousands of glowing particles, in a dark hall with
 * embers rising.
 *
 * The particle map (src/data/logo-points.json: { aspect, points: x, y, code triples, x and y in
 * 0..1000, code 0..49 gold by brightness, 50..99 red }) was sampled from the logo artwork. On load
 * the particles drift up from the floor like embers and gather from the sword outward. Touch it
 * (or move the cursor through it) and they scatter, then pull back into shape; a click or tap
 * bursts it.
 *
 * One 2D canvas with additive blending; no per-frame allocation; colours drawn in 16 batches.
 * It thins its particles by itself if a device can't keep up, sleeps while off screen or in a
 * background tab, and shows a still logo for reduced-motion users.
 *
 * `focusX` places the logo across the canvas (0..1), so text can sit beside it.
 */
export function ParticleLogo({ className, focusX = 0.5 }: { className?: string; focusX?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const cv = ref.current
    const ctx = cv?.getContext('2d')
    if (!cv || !ctx) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const nav = navigator as Navigator & { deviceMemory?: number }
    const lowEnd = (navigator.hardwareConcurrency || 8) <= 4 || (nav.deviceMemory ?? 8) <= 4
    const DPR = Math.min(window.devicePixelRatio || 1, lowEnd ? 1.25 : 1.75)
    const SRC = LOGO.points as number[]
    const ASPECT = LOGO.aspect
    const N = Math.floor(SRC.length / 3)

    let W = 0
    let H = 0
    const hx = new Float32Array(N)
    const hy = new Float32Array(N)
    const px = new Float32Array(N)
    const py = new Float32Array(N)
    const vx = new Float32Array(N)
    const vy = new Float32Array(N)
    const ph = new Float32Array(N) // idle shimmer phase
    const delay = new Float32Array(N) // when each particle starts to gather (ms)
    // colour buckets: 0-7 are the wings' reds, 8-15 the golds, dark to bright
    const B = 16
    const COLORS = Array.from({ length: B }, (_, k) => {
      const t = (k % 8) / 7
      return k < 8 ? `hsl(${352 + t * 6} ${78 - t * 8}% ${26 + t * 34}%)` : `hsl(${36 + t * 8} ${70 + t * 15}% ${28 + t * 54}%)`
    })
    const order = new Uint32Array(N)
    const bucketStart = new Uint32Array(B + 1)
    {
      const bucket = new Uint8Array(N)
      for (let i = 0; i < N; i++) {
        const l = SRC[i * 3 + 2]
        bucket[i] =
          l >= 50 ? Math.min(7, Math.floor(((l - 50 + Math.random() * 6) / 55) * 8)) : 8 + Math.min(7, Math.floor(((l + Math.random() * 6) / 55) * 8))
        ph[i] = Math.random() * Math.PI * 2
      }
      for (let i = 0; i < N; i++) bucketStart[bucket[i] + 1]++
      for (let c = 1; c <= B; c++) bucketStart[c] += bucketStart[c - 1]
      const fill = bucketStart.slice(0, B)
      for (let i = 0; i < N; i++) order[fill[bucket[i]]++] = i
    }

    // embers rising through the hall
    const E = lowEnd ? 40 : 80
    const ex = new Float32Array(E)
    const ey = new Float32Array(E)
    const es = new Float32Array(E)
    const ew = new Float32Array(E)
    const resetEmber = (k: number, anywhere: boolean) => {
      ex[k] = Math.random() * W
      ey[k] = anywhere ? Math.random() * H : H + 10
      es[k] = 0.3 + Math.random() * 0.9
      ew[k] = Math.random() * Math.PI * 2
    }

    let tw = 0 // logo width in px
    let th = 0
    let ox = 0
    let oy = 0
    const layout = (first: boolean) => {
      const r = cv.getBoundingClientRect()
      W = r.width
      H = r.height
      if (!W || !H) return
      cv.width = Math.round(W * DPR)
      cv.height = Math.round(H * DPR)
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0)
      // beside the text on wide screens, across the top on tall ones
      const tall = H > W * 1.1
      tw = tall ? W * 0.94 : Math.min(W * (focusX === 0.5 ? 0.86 : 0.56), H * 0.8 * ASPECT)
      th = tw / ASPECT
      ox = Math.min(W - tw - W * 0.02, Math.max(W * 0.02, W * focusX - tw / 2))
      oy = tall ? H * 0.2 : H * 0.46 - th / 2
      for (let i = 0; i < N; i++) {
        hx[i] = ox + (SRC[i * 3] / 1000) * tw
        hy[i] = oy + (SRC[i * 3 + 1] / 1000) * th
        if (first) {
          // start as embers scattered low in the hall
          px[i] = Math.random() * W
          py[i] = H * (0.75 + Math.random() * 0.35)
          vx[i] = vy[i] = 0
          // it gathers from its centre (the sword) outward
          delay[i] = Math.abs(SRC[i * 3] / 1000 - 0.64) * 2000 + Math.random() * 700
          if (delay[i] > maxDelay) maxDelay = delay[i]
        }
      }
      for (let k = 0; k < E; k++) resetEmber(k, true)
      snap.width = cv.width
      snap.height = cv.height
      resting = false
    }

    let mx = -1e4
    let my = -1e4
    const onMove = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect()
      mx = e.clientX - r.left
      my = e.clientY - r.top
      resting = false
      wake()
    }
    const onLeave = () => {
      mx = my = -1e4
    }
    const onDown = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect()
      const cx = e.clientX - r.left
      const cy = e.clientY - r.top
      for (let i = 0; i < N; i++) {
        const dx = px[i] - cx
        const dy = py[i] - cy
        const d = Math.sqrt(dx * dx + dy * dy) || 1
        const f = (22 + Math.random() * 26) * Math.max(0.3, 1 - d / (W * 0.6))
        vx[i] += (dx / d) * f
        vy[i] += (dy / d) * f - 2
      }
      resting = false
      wake()
    }
    cv.addEventListener('pointermove', onMove)
    cv.addEventListener('pointerleave', onLeave)
    cv.addEventListener('pointerdown', onDown)

    let raf = 0
    let visible = true
    let last = performance.now()
    const born = performance.now()
    let stride = lowEnd ? 2 : 1
    // once the logo has settled and nothing is touching it, it is drawn from a cached picture:
    // one image per frame instead of thousands of particles (the embers keep moving)
    let resting = false
    const snap = document.createElement('canvas')
    const sctx = snap.getContext('2d')!
    let maxDelay = 0
    let cost = 0
    let frames = 0
    const wake = () => {
      if (!raf && visible && !reduce) {
        last = performance.now()
        raf = requestAnimationFrame(frame)
      }
    }

    const frame = (now: number) => {
      raf = 0
      if (!W) return
      const dt = Math.min(2, (now - last) / 16.7)
      last = now
      const age = reduce ? 1e9 : now - born
      const t0 = performance.now()
      ctx.globalCompositeOperation = 'source-over'
      ctx.clearRect(0, 0, W, H)
      // warm glow behind the logo
      const gx = ox + tw * 0.45
      const gy = oy + th * 0.45
      const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, tw * 0.45)
      g.addColorStop(0, 'rgba(240,190,100,0.10)')
      g.addColorStop(0.5, 'rgba(170,25,20,0.07)')
      g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, W, H)
      ctx.globalCompositeOperation = 'lighter'

      const tsec = now / 1000
      if (resting) {
        ctx.drawImage(snap, 0, 0, W, H)
      } else {
      const R = Math.max(60, th * 0.256)
      const R2 = R * R
      let motion = 0
      for (let i = 0; i < N; i += stride) {
        let ax: number
        let ay: number
        if (age < delay[i]) {
          // still an ember, drifting
          ax = Math.sin(ph[i] + tsec * 2) * 0.04
          ay = -0.02
        } else {
          ax = (hx[i] - px[i]) * 0.05
          ay = (hy[i] - py[i]) * 0.05
        }
        const dx = px[i] - mx
        const dy = py[i] - my
        const d2 = dx * dx + dy * dy
        if (d2 < R2) {
          const d = Math.sqrt(d2) || 1
          const f = (1 - d / R) * 3.2
          ax += (dx / d) * f
          ay += (dy / d) * f
        }
        vx[i] = (vx[i] + ax * dt) * 0.86
        vy[i] = (vy[i] + ay * dt) * 0.86
        px[i] += vx[i] * dt
        py[i] += vy[i] * dt
        motion += Math.abs(vx[i]) + Math.abs(vy[i])
      }
      const draw = (c2: CanvasRenderingContext2D, shimmer: boolean) => {
        const sz = (stride > 1 ? 2.2 : 1.5) * Math.max(1, Math.min(1.5, tw / 700))
        const hs = sz / 2
        for (let c = 0; c < B; c++) {
          c2.fillStyle = COLORS[c]
          c2.globalAlpha = 0.72 + (c / B) * 0.28
          for (let j = bucketStart[c]; j < bucketStart[c + 1]; j++) {
            const i = order[j]
            if (i % stride) continue
            // a faint shimmer, as if heat were rising off the metal
            const sx = shimmer ? Math.sin(ph[i] + tsec * 1.3) * 0.5 : 0
            c2.fillRect(px[i] - hs + sx, py[i] - hs, sz, sz)
          }
        }
        c2.globalAlpha = 1
      }
      draw(ctx, true)
      // settled and untouched: cache it and draw the cache from now on
      if (!reduce && age > maxDelay + 900 && motion / (N / stride) < 0.02 && mx < -1e3) {
        sctx.setTransform(DPR, 0, 0, DPR, 0, 0)
        sctx.clearRect(0, 0, W, H)
        sctx.globalCompositeOperation = 'lighter'
        draw(sctx, false)
        resting = true
      }
      }
      // embers
      for (let k = 0; k < E; k++) {
        ey[k] -= es[k] * dt
        ex[k] += Math.sin(ew[k] + ey[k] * 0.02) * 0.35 * dt
        if (ey[k] < -10) resetEmber(k, false)
        const fl = 0.45 + 0.55 * Math.abs(Math.sin(ew[k] + tsec * 4))
        ctx.globalAlpha = fl * (0.4 + es[k] * 0.5)
        ctx.fillStyle = k % 6 ? '#f0c873' : '#e2402e'
        ctx.fillRect(ex[k], ey[k], 2, 2)
      }
      ctx.globalAlpha = 1
      cost = cost * 0.9 + (performance.now() - t0) * 0.1
      // a device that can't keep up gets fewer particles (measured while the logo is live)
      if (!resting && ++frames > 40 && cost > 8 && stride < 3) {
        stride++
        frames = 0
      }
      if (visible && !reduce) raf = requestAnimationFrame(frame)
    }

    layout(true)
    if (reduce) {
      px.set(hx)
      py.set(hy)
    }
    frame(performance.now())

    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting && !document.hidden
      wake()
    })
    io.observe(cv)
    const onVis = () => {
      visible = !document.hidden
      wake()
    }
    document.addEventListener('visibilitychange', onVis)
    const ro = new ResizeObserver(() => {
      layout(false)
      frame(performance.now())
    })
    ro.observe(cv)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
      document.removeEventListener('visibilitychange', onVis)
      cv.removeEventListener('pointermove', onMove)
      cv.removeEventListener('pointerleave', onLeave)
      cv.removeEventListener('pointerdown', onDown)
    }
  }, [focusX])

  return <canvas ref={ref} className={className} aria-hidden />
}
