import { useEffect, useRef } from 'react'
import { cn } from '../../utils/format'

/**
 * Liquid reveal: the front image shows by default; moving the pointer (or a finger) over it paints a
 * watery mask that reveals the back image underneath. The mask spreads from soft splats along the
 * pointer's path, curls with a swirl current, has a grainy, organic edge, and drains away when the
 * pointer leaves. Optional mouse parallax shifts both images slightly with the pointer.
 *
 * Settings:
 *  - preview: run the live effect (off = a still front image)
 *  - parallax, amount (px), smoothing (0..1, higher = softer): pointer parallax
 *  - radius: corner radius of the container (px)
 *  - feather: share of each side that fades into the page, so the picture has no visible box edge
 *  - size: splat size, as a share of the container width
 *  - strength: how bold each splat is (0..1)
 *  - returnTime: seconds for the mask to drain after the pointer leaves
 *  - grain: texture on the liquid edge (0..1)
 *  - swirl: curl of the flowing mask (0..1)
 *  - lag: seconds the liquid trails behind the pointer (0 = follows the pointer exactly)
 *
 * One 2D canvas; the mask lives in a small offscreen canvas (a quarter of the size) and is blurred
 * when drawn, which gives the soft, merging look of liquid. It sleeps when the
 * mask is empty and nothing moves, and off screen.
 */
export interface LiquidRevealProps {
  front: string
  back: string
  alt?: string
  className?: string
  preview?: boolean
  parallax?: boolean
  amount?: number
  smoothing?: number
  radius?: number
  size?: number
  strength?: number
  returnTime?: number
  grain?: number
  swirl?: number
  feather?: number
  lag?: number
}

export function LiquidReveal({
  front,
  back,
  alt = '',
  className,
  preview = true,
  parallax = true,
  amount = 10,
  smoothing = 0.12,
  radius = 0,
  size = 0.26,
  strength = 0.85,
  returnTime = 1.8,
  grain = 0.35,
  swirl = 0.55,
  feather = 0.05,
  lag = 0,
}: LiquidRevealProps) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const cv = ref.current
    const ctx = cv?.getContext('2d')
    if (!cv || !ctx) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const live = preview && !reduce
    const DPR = Math.min(window.devicePixelRatio || 1, 2)

    const load = (src: string) =>
      new Promise<HTMLImageElement>((res, rej) => {
        const im = new Image()
        im.decoding = 'async'
        im.onload = () => res(im)
        im.onerror = rej
        im.src = src
      })

    let W = 0
    let H = 0
    // the mask: alpha = how much of the back image shows
    const mask = document.createElement('canvas')
    const mctx = mask.getContext('2d')!
    const tmp = document.createElement('canvas')
    const tctx = tmp.getContext('2d')!
    const soft = document.createElement('canvas')
    const sctx = soft.getContext('2d')!
    const layer = document.createElement('canvas')
    const lctx = layer.getContext('2d')!
    // both pictures pre-rendered once at the canvas's own resolution (scaled, with the faded edges
    // baked in), so each frame only copies pixels 1:1 instead of resampling big images
    const fC = document.createElement('canvas')
    const bC = document.createElement('canvas')
    // a fixed noise tile for the grainy edge
    const noise = document.createElement('canvas')
    noise.width = noise.height = 64
    {
      const n = noise.getContext('2d')!
      const id = n.createImageData(64, 64)
      for (let i = 0; i < id.data.length; i += 4) {
        id.data[i] = id.data[i + 1] = id.data[i + 2] = 0
        id.data[i + 3] = Math.random() * 255
      }
      n.putImageData(id, 0, 0)
    }
    const MS = 0.25 // mask resolution relative to the canvas

    let imgF: HTMLImageElement | null = null
    let imgB: HTMLImageElement | null = null
    let raf = 0
    let visible = true
    let inside = false
    let px = -1
    let py = -1
    let lx = -1
    let ly = -1
    // the point the liquid actually flows from: it eases after the pointer, so the wash trails a little
    let fx = -1
    let fy = -1
    // parallax offset, eased toward the target
    let ox = 0
    let oy = 0
    let tx = 0
    let ty = 0
    let fill = 0 // how much mask there is (estimated from the last paint), so the loop can sleep when it's empty
    let lastPaint = -1e9
    let last = performance.now()
    // overscan around the pictures so parallax never shows an edge
    let pad = 0

    const layout = () => {
      const r = cv.getBoundingClientRect()
      W = r.width
      H = r.height
      if (!W || !H) return
      cv.width = Math.round(W * DPR)
      cv.height = Math.round(H * DPR)
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0)
      layer.width = cv.width
      layer.height = cv.height
      mask.width = Math.max(1, Math.round(W * MS))
      mask.height = Math.max(1, Math.round(H * MS))
      soft.width = tmp.width = mask.width
      soft.height = tmp.height = mask.height
      pad = parallax ? amount : 0
      prerender()
    }

    // the image scaled to cover the box (plus the parallax overscan), edges faded into the page
    const prerender = () => {
      for (const [c, im] of [
        [fC, imgF],
        [bC, imgB],
      ] as const) {
        if (!im || !W) continue
        const cw = W + pad * 2
        const ch = H + pad * 2
        c.width = Math.round(cw * DPR)
        c.height = Math.round(ch * DPR)
        const x = c.getContext('2d')!
        x.setTransform(DPR, 0, 0, DPR, 0, 0)
        const sc = Math.max(cw / im.naturalWidth, ch / im.naturalHeight)
        const w = im.naturalWidth * sc
        const h = im.naturalHeight * sc
        x.imageSmoothingQuality = 'high'
        x.drawImage(im, (cw - w) / 2, (ch - h) / 2, w, h)
        if (feather > 0) {
          x.globalCompositeOperation = 'destination-in'
          const gx = x.createLinearGradient(pad, 0, pad + W, 0)
          gx.addColorStop(0, 'rgba(0,0,0,0)')
          gx.addColorStop(feather, 'rgba(0,0,0,1)')
          gx.addColorStop(1 - feather, 'rgba(0,0,0,1)')
          gx.addColorStop(1, 'rgba(0,0,0,0)')
          x.fillStyle = gx
          x.fillRect(0, 0, cw, ch)
          const gy = x.createLinearGradient(0, pad, 0, pad + H)
          gy.addColorStop(0, 'rgba(0,0,0,0)')
          gy.addColorStop(feather * 0.6, 'rgba(0,0,0,1)')
          gy.addColorStop(1 - feather * 1.4, 'rgba(0,0,0,1)')
          gy.addColorStop(1, 'rgba(0,0,0,0)')
          x.fillStyle = gy
          x.fillRect(0, 0, cw, ch)
          x.globalCompositeOperation = 'source-over'
        }
      }
    }
    const drawImg = (c: CanvasRenderingContext2D, src: HTMLCanvasElement, dx: number, dy: number) => {
      c.drawImage(src, -pad + dx, -pad + dy, W + pad * 2, H + pad * 2)
    }

    const splat = (x: number, y: number, r: number, a: number) => {
      const g = mctx.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, `rgba(0,0,0,${a})`)
      g.addColorStop(0.55, `rgba(0,0,0,${a * 0.6})`)
      g.addColorStop(1, 'rgba(0,0,0,0)')
      mctx.fillStyle = g
      mctx.fillRect(x - r, y - r, r * 2, r * 2)
    }

    const frame = (now: number) => {
      raf = 0
      if (!W || !imgF) return
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const t = now / 1000

      // parallax
      if (parallax && live) {
        const k = Math.min(1, dt * 14 * (1 - Math.min(0.95, Math.max(0, smoothing))))
        ox += (tx - ox) * k
        oy += (ty - oy) * k
      }

      if (live && imgB) {
        const mw = mask.width
        const mh = mask.height
        // the current: redraw the mask onto itself in thin strips shifted by a travelling wave,
        // which makes it curl and flow instead of sitting still
        if (swirl > 0 && fill > 0.001) {
          tctx.clearRect(0, 0, mw, mh)
          tctx.drawImage(mask, 0, 0)
          mctx.clearRect(0, 0, mw, mh)
          const strip = 3
          const amp = swirl * 1.6
          for (let y = 0; y < mh; y += strip) {
            const sx = Math.sin(y * 0.07 + t * 1.4) * amp + Math.sin(y * 0.027 - t * 0.9) * amp * 0.6
            mctx.drawImage(tmp, 0, y, mw, strip, sx, y - Math.cos(y * 0.05 + t * 1.1) * amp * 0.35, mw, strip)
          }
        }
        // drain: faster once the pointer has left
        const drain = inside ? 0.25 : 1
        mctx.globalCompositeOperation = 'destination-out'
        mctx.fillStyle = `rgba(0,0,0,${Math.min(1, (dt / Math.max(0.2, returnTime)) * 2.2 * drain)})`
        mctx.fillRect(0, 0, mw, mh)
        mctx.globalCompositeOperation = 'source-over'
        // paint along the pointer's path so fast moves leave a continuous trail
        if (inside && px >= 0) {
          if (fx < 0 || lag <= 0) {
            fx = px
            fy = py
          } else {
            const k = 1 - Math.exp(-dt / Math.max(0.02, lag))
            fx += (px - fx) * k
            fy += (py - fy) * k
          }
          const r = Math.max(6, size * mw * 0.5)
          const steps = lx < 0 ? 1 : Math.min(24, Math.ceil(Math.hypot(fx - lx, fy - ly) / (r * 0.3)) || 1)
          for (let s = 1; s <= steps; s++) {
            const x = lx < 0 ? fx : lx + ((fx - lx) * s) / steps
            const y = lx < 0 ? fy : ly + ((fy - ly) * s) / steps
            const wob = 1 + Math.sin(t * 5 + s) * 0.1
            splat(x * MS, y * MS, r * wob, (strength * 0.45) / Math.sqrt(steps))
          }
          lastPaint = now
          lx = fx
          ly = fy
        }
        // edge grain: nibble the mask with noise, mostly where it is thin (the edge)
        if (grain > 0 && fill > 0.001) {
          mctx.globalCompositeOperation = 'destination-out'
          mctx.globalAlpha = grain * 0.12
          const p = mctx.createPattern(noise, 'repeat')
          if (p) {
            mctx.fillStyle = p
            mctx.save()
            mctx.translate((t * 37) % 64, (t * 23) % 64)
            mctx.fillRect(-64, -64, mw + 128, mh + 128)
            mctx.restore()
          }
          mctx.globalAlpha = 1
          mctx.globalCompositeOperation = 'source-over'
        }
        // how much mask is left: estimated from the time since the last paint (reading pixels back
        // from the GPU would stall the frame)
        fill = Math.max(0, 1 - (now - lastPaint) / (Math.max(0.2, returnTime) * 1000 * 1.5))
      }

      // compose: front, then the back image through the liquid mask
      ctx.clearRect(0, 0, W, H)
      drawImg(ctx, fC, ox * 0.6, oy * 0.6)
      if (live && imgB && fill > 0.001) {
        lctx.setTransform(DPR, 0, 0, DPR, 0, 0)
        lctx.clearRect(0, 0, W, H)
        // the blurred mask is what gives the soft, merging edge of liquid
        sctx.clearRect(0, 0, soft.width, soft.height)
        sctx.filter = `blur(${Math.max(0.6, W * 0.01 * MS)}px)`
        sctx.drawImage(mask, 0, 0)
        sctx.filter = 'none'
        for (let k = 0; k < 3; k++) lctx.drawImage(soft, 0, 0, W, H)
        lctx.globalCompositeOperation = 'source-in'
        drawImg(lctx, bC, ox, oy)
        lctx.globalCompositeOperation = 'source-over'
        ctx.drawImage(layer, 0, 0, W, H)
      }
      const moving = inside || fill > 0.002 || (parallax && (Math.abs(tx - ox) > 0.05 || Math.abs(ty - oy) > 0.05))
      if (live && visible && moving) raf = requestAnimationFrame(frame)
    }
    const wake = () => {
      if (!raf && visible) {
        last = performance.now()
        raf = requestAnimationFrame(frame)
      }
    }

    // offsetX/Y come with the event: no layout read on every move
    const pos = (e: PointerEvent) => [e.offsetX, e.offsetY] as const
    const onMove = (e: PointerEvent) => {
      const [x, y] = pos(e)
      px = x
      py = y
      inside = true
      if (parallax) {
        tx = ((x / W) * 2 - 1) * -amount
        ty = ((y / H) * 2 - 1) * -amount
      }
      wake()
    }
    const onLeave = () => {
      inside = false
      lx = ly = -1
      fx = fy = -1
      tx = ty = 0
      wake()
    }
    const onDown = (e: PointerEvent) => {
      // a tap: one big splat, so phones get the reveal too
      const [x, y] = pos(e)
      const r = Math.max(8, size * mask.width * 0.9)
      for (let k = 0; k < 3; k++) splat(x * MS + (Math.random() - 0.5) * r * 0.5, y * MS + (Math.random() - 0.5) * r * 0.5, r, strength * 0.6)
      lastPaint = performance.now()
      fill = 1
      onMove(e)
      if (e.pointerType !== 'mouse') setTimeout(onLeave, 900)
    }

    let cancelled = false
    Promise.all([load(front), live ? load(back) : Promise.resolve(null)])
      .then(([f, b]) => {
        if (cancelled) return
        imgF = f
        imgB = b
        layout()
        prerender()
        frame(performance.now())
      })
      .catch(() => {})

    if (live) {
      cv.addEventListener('pointermove', onMove)
      cv.addEventListener('pointerleave', onLeave)
      cv.addEventListener('pointerdown', onDown)
    }
    const ro = new ResizeObserver(() => {
      layout()
      frame(performance.now())
    })
    ro.observe(cv)
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting
      if (visible) wake()
    })
    io.observe(cv)
    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      cv.removeEventListener('pointermove', onMove)
      cv.removeEventListener('pointerleave', onLeave)
      cv.removeEventListener('pointerdown', onDown)
    }
  }, [front, back, preview, parallax, amount, smoothing, size, strength, returnTime, grain, swirl, feather, lag])

  return <canvas ref={ref} role="img" aria-label={alt} className={cn('block h-full w-full touch-pan-y', className)} style={{ borderRadius: radius }} />
}
