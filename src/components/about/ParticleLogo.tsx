import { useEffect, useRef } from 'react'
import LOGO from '../../data/logo-points.json'
import { IMG } from '../../config/images'

/**
 * The official Cognitia logo built from thousands of glowing particles, in a dark hall with
 * embers rising.
 *
 * The particle map (src/data/logo-points.json: { aspect, points: x, y, code triples, x and y in
 * 0..1000, code 0..49 gold by brightness, 50..99 red }) was sampled from the logo artwork. For finer
 * detail the artwork is sampled again on load into many more, smaller particles, but only along the
 * strokes that map covers, so the hollow letters and gaps stay empty (see detailPoints). On load
 * the particles drift up from the floor like embers and gather from the sword outward. Move the
 * cursor (or a finger) through it and the particles part and swirl like water around a hand,
 * trailing a wake, then flow back into shape; a click or tap sends a ripple across it.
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
    const nav = navigator as Navigator & { deviceMemory?: number }
    const lowEnd = (navigator.hardwareConcurrency || 8) <= 4 || (nav.deviceMemory ?? 8) <= 4
    // detail: the emblem artwork is sampled finely, but only along the strokes the map already has
    // (fewer particles on small screens and slow devices); until it is ready, or if it fails, the
    // map itself is used, its points split into clusters of smaller ones
    const small = lowEnd || window.innerWidth < 768
    let cancelled = false
    let stop = () => {}
    detailPoints(small ? 1.9 : 1.35, small ? 30000 : 52000).then((pts) => {
      if (!cancelled) stop = run(cv, ctx, pts ?? densify(LOGO.points as number[], small ? 2 : 3), lowEnd, focusX)
    })
    return () => {
      cancelled = true
      stop()
    }
  }, [focusX])

  return <canvas ref={ref} className={className} aria-hidden />
}

/**
 * Samples the emblem artwork on a fine jittered grid (`step` image pixels), keeping only pixels that
 * lie on the strokes of the hand-made map (a map point within 3 units of 1000), so hollow letters and
 * the gaps in the wings stay empty. Red or gold comes from the nearest map point, brightness from the
 * artwork; darker pixels are kept more sparsely, as in the map. At most `max` points.
 */
async function detailPoints(step: number, max: number): Promise<number[] | null> {
  try {
    const img = new Image()
    img.src = IMG.brand.emblem
    await img.decode()
    const w = img.naturalWidth
    const h = img.naturalHeight
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const x = c.getContext('2d', { willReadFrequently: true })
    if (!x) return null
    x.drawImage(img, 0, 0)
    const a = x.getImageData(0, 0, w, h).data
    const src = LOGO.points as number[]
    const n = src.length / 3
    const cell = new Map<number, number[]>()
    for (let i = 0; i < n; i++) {
      const k = Math.floor(src[i * 3 + 1] / 5) * 1000 + Math.floor(src[i * 3] / 5)
      const list = cell.get(k)
      if (list) list.push(i)
      else cell.set(k, [i])
    }
    const R2 = 3 * 3
    const out: number[] = []
    for (let gy = 0; gy < h; gy += step)
      for (let gx = 0; gx < w; gx += step) {
        const px = Math.min(w - 1, Math.floor(gx + Math.random() * step))
        const py = Math.min(h - 1, Math.floor(gy + Math.random() * step))
        const o = (py * w + px) * 4
        if (a[o + 3] < 60) continue
        const X = (px / w) * 1000
        const Y = (py / h) * 1000
        // the nearest map point, if one is close enough: otherwise this pixel is off the strokes
        let best = R2
        let code = -1
        const cx = Math.floor(X / 5)
        const cy = Math.floor(Y / 5)
        for (let b = -1; b <= 1; b++)
          for (let d = -1; d <= 1; d++)
            for (const i of cell.get((cy + b) * 1000 + cx + d) ?? []) {
              const q = (src[i * 3] - X) ** 2 + (src[i * 3 + 1] - Y) ** 2
              if (q <= best) {
                best = q
                code = src[i * 3 + 2]
              }
            }
        if (code < 0) continue
        const lum = Math.min(1, (0.3 * a[o] + 0.59 * a[o + 1] + 0.11 * a[o + 2]) / 235)
        if (Math.random() > 0.3 + 0.7 * lum) continue
        out.push(X, Y, (code >= 50 ? 50 : 0) + Math.round(lum * 49))
      }
    if (out.length < 3000 * 3) return null
    // too many for this device: keep a random share
    while (out.length > max * 3) {
      const i = Math.floor(Math.random() * (out.length / 3)) * 3
      out[i] = out[out.length - 3]
      out[i + 1] = out[out.length - 2]
      out[i + 2] = out[out.length - 1]
      out.length -= 3
    }
    return out
  } catch {
    return null
  }
}

/**
 * Each point of the map becomes `per` particles: itself plus copies jittered within a fraction of
 * the distance to its nearest neighbour (never more than 2.5 units of 1000), so the strokes get
 * denser and finer while gaps and hollow letters stay exactly as empty as before.
 */
function densify(src: number[], per: number): number[] {
  if (per <= 1) return src
  const n = src.length / 3
  const cell = new Map<number, number[]>()
  const key = (x: number, y: number) => Math.floor(y / 10) * 1000 + Math.floor(x / 10)
  for (let i = 0; i < n; i++) {
    const k = key(src[i * 3], src[i * 3 + 1])
    const list = cell.get(k)
    if (list) list.push(i)
    else cell.set(k, [i])
  }
  const out: number[] = []
  for (let i = 0; i < n; i++) {
    const x = src[i * 3]
    const y = src[i * 3 + 1]
    const code = src[i * 3 + 2]
    let best = 100
    const cx = Math.floor(x / 10)
    const cy = Math.floor(y / 10)
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++)
        for (const j of cell.get((cy + b) * 1000 + cx + a) ?? []) {
          if (j === i) continue
          const d = (src[j * 3] - x) ** 2 + (src[j * 3 + 1] - y) ** 2
          if (d < best) best = d
        }
    const r = Math.min(2.5, Math.sqrt(best) * 0.7)
    out.push(x, y, code)
    for (let c = 1; c < per; c++) {
      const ang = Math.random() * Math.PI * 2
      const rr = r * Math.sqrt(Math.random())
      out.push(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr, code)
    }
  }
  return out
}

/** Runs the particle logo on the canvas; returns a function that stops it. */
function run(cv: HTMLCanvasElement, ctx: CanvasRenderingContext2D, SRC: number[], lowEnd: boolean, focusX: number) {
  {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const DPR = Math.min(window.devicePixelRatio || 1, lowEnd ? 1.25 : 1.75)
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
    // the pointer's own speed, so the particles it passes are carried along in its wake
    let pvx = 0
    let pvy = 0
    const onMove = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect()
      const nx = e.clientX - r.left
      const ny = e.clientY - r.top
      if (mx > -1e3) {
        pvx = pvx * 0.6 + (nx - mx) * 0.4
        pvy = pvy * 0.6 + (ny - my) * 0.4
      }
      mx = nx
      my = ny
      resting = false
      wake()
    }
    const onLeave = () => {
      mx = my = -1e4
      pvx = pvy = 0
    }
    // a tap sends a ripple: a ring that travels outward and lifts the particles it passes
    const ripples: { x: number; y: number; t: number }[] = []
    const onDown = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect()
      ripples.push({ x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() })
      if (ripples.length > 3) ripples.shift()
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
      const R = Math.max(60, th * 0.27)
      const R2 = R * R
      // live ripples: ring radius grows ~0.7 px/ms and fades over 1.4 s
      for (let k = ripples.length - 1; k >= 0; k--) if (now - ripples[k].t > 1400) ripples.splice(k, 1)
      const speed = Math.min(30, Math.hypot(pvx, pvy))
      pvx *= 0.9
      pvy *= 0.9
      let motion = 0
      for (let i = 0; i < N; i += stride) {
        let ax: number
        let ay: number
        if (age < delay[i]) {
          // still an ember, drifting
          ax = Math.sin(ph[i] + tsec * 2) * 0.04
          ay = -0.02
        } else {
          // a soft spring home, plus a slow current while the particle is still away from it
          const ox2 = hx[i] - px[i]
          const oy2 = hy[i] - py[i]
          ax = ox2 * 0.022
          ay = oy2 * 0.022
          const away = Math.min(1, (Math.abs(ox2) + Math.abs(oy2)) / 40)
          if (away > 0.02) {
            ax += Math.sin(py[i] * 0.018 + tsec * 1.6 + ph[i] * 0.3) * 0.22 * away
            ay += Math.cos(px[i] * 0.018 + tsec * 1.3) * 0.16 * away
          }
        }
        const dx = px[i] - mx
        const dy = py[i] - my
        const d2 = dx * dx + dy * dy
        if (d2 < R2) {
          const d = Math.sqrt(d2) || 1
          const k = 1 - d / R
          const f = k * k
          // part around the hand, swirl past it, and get carried along in its wake
          ax += (dx / d) * f * 1.4 + (-dy / d) * f * 1.1 * (speed > 0.5 ? 1 : 0.35) + pvx * f * 0.06
          ay += (dy / d) * f * 1.4 + (dx / d) * f * 1.1 * (speed > 0.5 ? 1 : 0.35) + pvy * f * 0.06
        }
        for (let k = 0; k < ripples.length; k++) {
          const rp = ripples[k]
          const life = (now - rp.t) / 1400
          const ring = (now - rp.t) * 0.7
          const rx = px[i] - rp.x
          const ry = py[i] - rp.y
          const rd = Math.sqrt(rx * rx + ry * ry) || 1
          const band = Math.abs(rd - ring)
          if (band < 26) {
            const f = (1 - band / 26) * (1 - life) * 2.4
            ax += (rx / rd) * f
            ay += (ry / rd) * f - f * 0.4
          }
        }
        vx[i] = (vx[i] + ax * dt) * 0.9
        vy[i] = (vy[i] + ay * dt) * 0.9
        px[i] += vx[i] * dt
        py[i] += vy[i] * dt
        motion += Math.abs(vx[i]) + Math.abs(vy[i])
      }
      const draw = (c2: CanvasRenderingContext2D, shimmer: boolean) => {
        const sz = (stride > 1 ? 1.5 : 0.95) * Math.max(1, Math.min(1.5, tw / 700))
        const hs = sz / 2
        for (let c = 0; c < B; c++) {
          c2.fillStyle = COLORS[c]
          c2.globalAlpha = 0.6 + (c / B) * 0.32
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
      if (!reduce && age > maxDelay + 900 && motion / (N / stride) < 0.02 && mx < -1e3 && !ripples.length) {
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
  }
}
