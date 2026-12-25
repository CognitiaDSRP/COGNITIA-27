import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { ArrowRight, ChevronsRight, Menu, User, X } from 'lucide-react'
import { FEST } from '../../config/fest'
import { useAuth } from '../../context/AuthContext'
import { cn, fmtDate, fmtOrdinalDay } from '../../utils/format'
import { lockPageScroll } from '../../utils/scrollLock'
import { IMG } from '../../config/images'
import { BrandLogo } from '../common/Logo'
import { CartButton } from '../cart/Cart'
import { EmblemIntro, preloadEmblem, ShockwaveLayer, useShockwave } from './EmblemIntro'


/**
 * The landing page as a scroll-driven film, in the style of Apple product pages.
 *
 * The enhanced film is exported as a WebP image sequence (661 frames, every real frame, in
 * three sizes: 2560px for big high-density screens on a fast
 * link, 1920px for other large screens, 1024px for small ones). Every frame is shown whole on any screen shape
 * (never cropped); space the frame doesn't fill is lit by a soft, blurred glow of the same frame.
 * Scrolling drives a canvas through the frames. The playhead eases toward
 * the scroll position and neighbouring frames are cross-blended, so motion stays smooth at any
 * scroll speed. Frames load coarse-to-fine (every 8th, then 4th, 2nd, all), so scrolling works
 * within a second and sharpens as the rest arrives.
 *
 * Frames 0-420 are the throne rising on the fire tornado; 421-660 are the trophy clip (graded to
 * match the film and cross-faded out of frame 420): the
 * trophy crashes onto the battlements. The whole film, trophy clip included, follows the scroll frame
 * by frame at one even pace. As the dragons land (TITLE_FRAME) the Cognitia logo strikes in on the
 * right (sword bash) and two small buttons (Events, Register) appear; the film then holds on its last
 * frame. Scrolling back above TITLE_FRAME takes the title away again.
 *
 * The trophy clip (files 421-660) comes from a re-rendered source without the explosion on the
 * right, so the dragons land on a quiet battlement; its frames were AI-upscaled and graded to match
 * the rest of the film, with the generator's watermark removed.
 * Nothing sits below the film; the rest of the site is reached through the navigation.
 */

/**
 * Cache keys for the frame files, per range: bump only the range whose files changed, so browsers
 * and the CDN keep serving every unchanged frame from cache instead of fetching the whole film again.
 * Frames 0-420 (the throne) are unchanged since version 3; 421-660 (the trophy clip) are new in 6.
 */
const FILM_VERSION = { throne: 3, clip: 6 }
const CLIP_FIRST = 421

const FILM = {
  /** frames in the film */
  count: 661,
  /** 2560 wide, for big or high-density screens on a good connection */
  qhd: '/film/qhd/',
  hd: '/film/hd/',
  sd: '/film/sd/',
  posterLast: '/video/poster-last.webp',
}
/** Share of the page's scroll used by the film; the rest belongs to the title screen. */
const FILM_END = 0.9
/**
 * Frame of the trophy clip at which the Cognitia title starts (the sword strikes IMPACT_AT later,
 * about 1.5 s, as the dissolve reveals the dragons), so the title arrives while the film still moves.
 */
const TITLE_FRAME = 492

/** Film frame for a share (0-1) of the film's scroll: one even pace through every frame. */
function frameAt(share: number) {
  return share * (FILM.count - 1)
}

const NAV = [
  ['Events', '/events'],
  ['Schedule', '/schedule'],
  ['Sponsors', '/sponsors'],
  ['Gallery', '/gallery'],
  ['About', '/about'],
] as const

function frameUrl(base: string, i: number) {
  return `${base}${String(i).padStart(3, '0')}.webp?v=${i < CLIP_FIRST ? FILM_VERSION.throne : FILM_VERSION.clip}`
}

/**
 * Frame engine for the scroll film.
 *
 * Every frame is downloaded once as a compressed blob (coarse-to-fine, so the whole film is
 * scrubbable within a second). Only the frames around the playhead are decoded, off the main
 * thread with createImageBitmap, and decoding runs ahead in the direction you are scrolling.
 * Decoded frames far from the playhead are released, so memory stays flat however long the
 * film is. Result: every draw is a ready GPU bitmap, never a decode, so scrolling never stalls.
 */
class FrameEngine {
  blobs: (Blob | null)[]
  bitmaps = new Map<number, ImageBitmap>()
  pending = new Set<number>()
  version = 0
  center = 0
  private readonly cap: number
  private readonly count: number

  constructor(count: number, cap: number) {
    this.count = count
    this.cap = cap
    this.blobs = Array(count).fill(null)
  }

  /** Ask for these frames to be decoded (in priority order). */
  want(indices: number[]) {
    for (const i of indices) {
      if (this.pending.size >= 4) return
      if (i < 0 || i >= this.count) continue
      const blob = this.blobs[i]
      if (!blob || this.bitmaps.has(i) || this.pending.has(i)) continue
      this.pending.add(i)
      createImageBitmap(blob)
        .then((bmp) => {
          this.bitmaps.set(i, bmp)
          this.version++
          this.evict()
        })
        .catch(() => {})
        .finally(() => this.pending.delete(i))
    }
  }

  private evict() {
    while (this.bitmaps.size > this.cap) {
      let far = -1
      let farDist = -1
      for (const k of this.bitmaps.keys()) {
        const d = Math.abs(k - this.center)
        if (d > farDist) {
          farDist = d
          far = k
        }
      }
      this.bitmaps.get(far)?.close()
      this.bitmaps.delete(far)
    }
  }

  /** The decoded frame closest to i (exact if ready). */
  best(i: number): ImageBitmap | null {
    const exact = this.bitmaps.get(i)
    if (exact) return exact
    for (let d = 1; d < this.count; d++) {
      const lo = this.bitmaps.get(i - d)
      if (lo) return lo
      const hi = this.bitmaps.get(i + d)
      if (hi) return hi
    }
    return null
  }

  dispose() {
    for (const b of this.bitmaps.values()) b.close()
    this.bitmaps.clear()
  }
}

/** Downloads every frame (coarse-to-fine) into the engine and reports progress. */
function useFrameEngine(base: string, cap: number, enabled: boolean) {
  const engine = useRef<FrameEngine | null>(null)
  if (!engine.current) engine.current = new FrameEngine(FILM.count, cap)
  const [loaded, setLoaded] = useState(0)
  const [firstPass, setFirstPass] = useState(false)
  useEffect(() => {
    if (!enabled) return
    const e = engine.current!
    const controller = new AbortController()
    const { signal } = controller
    const order: number[] = []
    const seen = new Set<number>()
    for (const step of [16, 8, 4, 2, 1]) {
      for (let i = 0; i < FILM.count; i += step) {
        if (!seen.has(i)) {
          seen.add(i)
          order.push(i)
        }
      }
    }
    const firstPassSize = Math.ceil(FILM.count / 16)
    let next = 0
    let done = 0
    const worker = async () => {
      while (!signal.aborted && next < order.length) {
        const i = order[next++]
        try {
          const res = await fetch(frameUrl(base, i), { signal })
          if (res.ok) e.blobs[i] = await res.blob()
        } catch {
          /* a missing frame falls back to its neighbours */
        }
        done++
        if (!signal.aborted) {
          if (i === 0) e.want([0])
          if (done % 4 === 0 || done === order.length) setLoaded(done)
          if (done >= firstPassSize) setFirstPass(true)
        }
      }
    }
    for (let w = 0; w < 6; w++) worker()
    return () => controller.abort()
  }, [base, enabled])
  useEffect(() => () => engine.current?.dispose(), [])
  return { engine, loaded, firstPass }
}

export function Cinematic() {
  const reduce = useReducedMotion()
  const wrap = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const rings = useShockwave(stage)
  const [base] = useState(() => {
    const nav = navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string }; deviceMemory?: number }
    const conn = nav.connection
    // pick by the width the frame will actually be drawn at (see `place` in the draw loop)
    const tall = window.innerHeight > window.innerWidth
    const drawnWidth = (tall ? window.innerWidth : Math.max(window.innerWidth, (window.innerHeight * 16) / 9)) * Math.min(window.devicePixelRatio || 1, 2)
    if (conn?.saveData || drawnWidth <= 1100) return FILM.sd
    // the sharpest set only where it shows: drawn wider than 1080p, a fast link and enough memory
    const fast = !conn?.effectiveType || conn.effectiveType === '4g'
    return drawnWidth > 2100 && fast && (nav.deviceMemory ?? 8) >= 4 ? FILM.qhd : FILM.hd
  })
  // how many decoded frames to keep around the playhead (≈2.4 MB each at 1024px, ≈8 MB at 1080p,
  // ≈15 MB at 1440p); phones and laptops with little memory keep fewer, so the tab never runs out
  const [lowMem] = useState(() => ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <= 4)
  const { engine, loaded, firstPass } = useFrameEngine(base, base === FILM.qhd ? 26 : base === FILM.hd ? (lowMem ? 24 : 40) : lowMem ? 36 : 64, !reduce)
  const [minIntro, setMinIntro] = useState(true)
  const [finale, setFinale] = useState(false)
  // landscape screens: the trophy scene on the left, the logo on the right; tall ones stack them
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.innerWidth >= window.innerHeight * 1.05)
  useEffect(() => {
    const on = () => setWide(window.innerWidth >= window.innerHeight * 1.05)
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  const { scrollYProgress } = useScroll({ target: wrap, offset: ['start start', 'end end'] })
  const hint = useTransform(scrollYProgress, [0, 0.02], [1, 0])
  const settleTimer = useRef<number | null>(null)
  const previousProgress = useRef(0)
  const scrollDirection = useRef(1)

  useEffect(() => () => {
    if (settleTimer.current !== null) window.clearTimeout(settleTimer.current)
  }, [])

  // the loading screen stays up for at least a moment (so it never just flickers), and until the
  // first pass of frames, the logo and the fonts are ready
  const [assets, setAssets] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setMinIntro(false), 2200)
    const logo = new Image()
    logo.src = IMG.brand.emblem
    Promise.all([logo.decode().catch(() => {}), document.fonts?.ready.catch(() => {})]).then(() => setAssets(true))
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    preloadEmblem()
  }, [])

  const intro = minIntro || !firstPass || !assets
  useMotionValueEvent(scrollYProgress, 'change', (p) => {
    // the finale itself starts from the draw loop; scrolling back above its frame takes it away
    if (frameAt(Math.min(1, p / FILM_END)) < TITLE_FRAME - 8 && finale) setFinale(false)

    const delta = p - previousProgress.current
    if (Math.abs(delta) > 0.00005) scrollDirection.current = delta > 0 ? 1 : -1
    previousProgress.current = p

    if (settleTimer.current !== null) window.clearTimeout(settleTimer.current)
    if (!firstPass || reduce) return

    // If scrolling pauses between frames, move to the next frame that is already decoded.
    // This keeps the page playhead and the canvas in sync instead of holding on a stale frame.
    settleTimer.current = window.setTimeout(() => {
      const e = engine.current
      const el = wrap.current
      if (!e || !el) return

      const target = frameAt(Math.min(1, p / FILM_END))
      // Use wider-spaced settle points so the auto-scroll doesn't react to every decoded frame.
      // The film still renders all decoded frames; only the scroll targets are thinned out.
      const ready = [...e.bitmaps.keys()].filter((frame) => frame % 16 === 0 || frame === FILM.count - 1)
      const forward = scrollDirection.current > 0
      const directional = ready.filter((frame) => forward ? frame >= target : frame <= target)
      // Never fall back to a frame behind the current scroll direction. If no ready target is
      // ahead yet, leave the playhead where it is and let the next scroll update try again.
      if (!directional.length) return
      const candidate = forward ? Math.min(...directional) : Math.max(...directional)

      // A nearby decoded frame is a useful settle point. Farther frames belong to active
      // scrubbing and should not pull the user's page position across a large section.
      if (Math.abs(candidate - target) < 0.35 || Math.abs(candidate - target) > 18) return

      const frameProgress = (candidate / (FILM.count - 1)) * FILM_END
      const maxScroll = Math.max(0, el.offsetHeight - window.innerHeight)
      window.scrollTo({
        top: el.offsetTop + maxScroll * frameProgress,
        behavior: 'instant',
      })
    }, 140)
  })

  /** set by Skip: the playhead jumps straight to the last frame */
  const jump = useRef(false)
  const startFinale = useRef(() => {})
  useEffect(() => {
    startFinale.current = () => setFinale(true)
  }, [])

  // Draw loop: ease the playhead toward the scroll position, decode ahead, blend neighbours.
  useEffect(() => {
    if (reduce) return
    const e = engine.current!
    const cv = canvas.current!
    const ctx = cv.getContext('2d', { alpha: false })!
    let current = 0
    let drawn = -1
    let drawnVersion = -1
    let dir = 1
    let raf = 0
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      cv.width = Math.round(cv.clientWidth * dpr)
      cv.height = Math.round(cv.clientHeight * dpr)
      drawn = -1
    }
    size()
    window.addEventListener('resize', size)
    // ambient glow: the frame shrunk, blurred and stretched back up = a cheap, smooth backdrop
    const glow = document.createElement('canvas')
    glow.width = 128
    glow.height = 72
    const gctx = glow.getContext('2d', { alpha: false })!
    gctx.filter = 'blur(6px)' // tiny canvas, so this blur costs almost nothing
    /**
     * Where the frame goes. Landscape screens (laptops, wide monitors, tablets sideways): the frame
     * fills the screen edge to edge, trimming at most a thin band. Tall screens (phones upright),
     * where filling would cut away most of the picture: the whole frame, with a glow around it.
     */
    const place = (img: ImageBitmap) => {
      const cover = Math.max(cv.width / img.width, cv.height / img.height)
      const kept = Math.min(cv.width / (img.width * cover), cv.height / (img.height * cover))
      const s = kept >= 0.74 ? cover : Math.min(cv.width / img.width, cv.height / img.height)
      const w = Math.round(img.width * s)
      const h = Math.round(img.height * s)
      return { x: Math.round((cv.width - w) / 2), y: Math.round((cv.height - h) / 2), w, h }
    }
    const fit = (img: ImageBitmap, alpha: number) => {
      const r = place(img)
      ctx.globalAlpha = alpha
      ctx.drawImage(img, r.x, r.y, r.w, r.h)
    }
    const backdrop = (img: ImageBitmap) => {
      gctx.drawImage(img, -12, -12, glow.width + 24, glow.height + 24)
      // stretched to the whole screen (not zoomed), so the glow carries the frame's own colours
      const px = cv.width * 0.08
      const py = cv.height * 0.08
      ctx.globalAlpha = 1
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(glow, -px, -py, cv.width + px * 2, cv.height + py * 2)
      ctx.fillStyle = 'rgba(6,4,4,0.5)'
      ctx.fillRect(0, 0, cv.width, cv.height)
    }
    const fills = (img: ImageBitmap) => {
      const r = place(img)
      return r.x <= 0 && r.y <= 0
    }
    let speed = 0
    let last = performance.now()
    /** when the exact last frame first went on screen (0 = not showing) */
    let lastFrameSince = 0
    const tick = (now: number) => {
      const dt = Math.min(50, now - last) / 16.67 // in 60 Hz frames, so 120 Hz screens move the same
      last = now
      const final = FILM.count - 1
      const target = frameAt(Math.min(1, scrollYProgress.get() / FILM_END))
      if (jump.current) {
        jump.current = false
        current = final
        speed = 0
      }
      if (Math.abs(target - current) > 0.05) dir = target > current ? 1 : -1
      // Settled motion: glide toward the scroll position, but never faster than about 1.6x the
      // film's real speed, so a hard flick of the wheel never makes the picture lurch up or down.
      const goal = Math.abs(target - current) < 0.02 ? Math.round(target) : target
      {
        let step = (goal - current) * (1 - Math.pow(1 - 0.14, dt))
        // The speed limit grows with how far the scroll is ahead: gentle scrolling plays at about
        // the film's real speed, a fast flick lets the film race to catch up (up to ~5x), so
        // scrolling quickly moves the film quickly instead of leaving it crawling behind.
        const behind = Math.abs(goal - current)
        const maxStep = 0.65 * dt * Math.min(5, 1 + behind / 18)
        if (Math.abs(step) > maxStep) step = Math.sign(step) * maxStep
        // ease into and out of the speed limit instead of snapping to it
        if (speed * step < 0) speed = 0 // reversing: start from rest, never drift the old way
        speed += (step - speed) * Math.min(1, 0.25 * dt)
        current += Math.abs(speed) > Math.abs(step) ? step : speed
        if (Math.abs(goal - current) < 0.002) {
          current = goal
          speed = 0
        }
      }

      const a = Math.floor(current)
      e.center = a
      // decode: the two frames on screen, then ahead in the scroll direction, then a few behind
      const wanted = [a, a + 1, Math.round(target)]
      for (let k = 1; k <= 14; k++) wanted.push(a + dir * (k + 1))
      for (let k = 1; k <= 4; k++) wanted.push(a - dir * k)
      e.want(wanted)

      if (Math.abs(current - drawn) > 0.001 || e.version !== drawnVersion) {
        const t = current - a
        // moving at speed: show the nearest real frame (crisp, no double image);
        // gliding slowly or settling: cross-fade neighbours so motion stays silky
        const blend = Math.abs(speed) < 0.3
        const fa = e.best(blend ? a : Math.round(current))
        // only ever blend with the true next frame: blending with a stand-in a few frames away
        // (one not decoded yet) is what made doubled, cluttered pictures
        const fb = blend ? (e.bitmaps.get(Math.min(FILM.count - 1, a + 1)) ?? null) : null
        if (fa) {
          if (!fills(fa)) backdrop(fa)
          ctx.imageSmoothingQuality = 'high'
          fit(fa, 1)
          if (fb && fb !== fa && t > 0.01) fit(fb, t)
          ctx.globalAlpha = 1
          drawn = current
          drawnVersion = e.version
        }
      }
      // The title starts at TITLE_FRAME, so the sword strikes as the dragons are revealed and the
      // film is still moving under the scroll. After Skip it starts once the final frame is on screen.
      const atEnd = scrollYProgress.get() >= FILM_END - 0.001
      if (current >= TITLE_FRAME && target >= TITLE_FRAME) startFinale.current()
      const onLast = current >= final - 0.001 && e.bitmaps.has(final) && atEnd
      if (!onLast) lastFrameSince = 0
      else if (!lastFrameSince) lastFrameSince = now
      else if (now - lastFrameSince > 350) startFinale.current()
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', size)
    }
  }, [reduce, engine, scrollYProgress, startFinale])

  // Skip: straight to the end of the film and its title screen
  const skip = () => {
    const el = wrap.current
    if (!el) return
    jump.current = true
    window.scrollTo({ top: el.offsetTop + el.offsetHeight - window.innerHeight, behavior: 'instant' })
  }

  if (reduce) {
    return (
      <section className="relative min-h-dvh bg-ink-950">
        <img src={FILM.posterLast} alt="" className="absolute inset-0 h-full w-full object-cover opacity-50" />
        <Hud />
        <div className="relative flex min-h-dvh flex-col items-center justify-center px-5 py-[min(4rem,12dvh)] text-center md:pt-20 md:pb-6">
          <EmblemIntro className="w-[min(100%,54dvh,460px)] md:w-[min(88vw,64dvh,720px)]" />
          <FinaleButtons />
        </div>
      </section>
    )
  }

  const firstPassPct = Math.min(100, (loaded / Math.ceil(FILM.count / 16)) * 100)
  // what the loading screen shows: frames, then the logo and fonts make up the last part
  const loadPct = Math.min(100, firstPassPct * 0.9 + (assets ? 10 : 0))

  return (
    <div ref={wrap} className="relative h-[1180vh] bg-ink-950">
      <section ref={stage} aria-label="The Legend of Cognitia" data-loaded={loaded} data-finale={finale} className="sticky top-0 h-dvh overflow-clip bg-ink-950 select-none">
        {/* the film: it never moves; at the end the logo comes to it */}
        <canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full" />

        {/* grade */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_95%_90%_at_50%_50%,transparent_70%,rgb(5_4_4/.45)_100%)]" aria-hidden />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[18%] bg-gradient-to-t from-ink-950/70 via-ink-950/15 to-transparent" aria-hidden />
        {/* at the end, a soft shade on the logo's side of the picture so the logo reads over the film */}
        <motion.div
          initial={false}
          animate={{ opacity: finale ? 1 : 0 }}
          transition={{ duration: 1.6, ease: 'easeOut' }}
          className={cn(
            'pointer-events-none absolute inset-0',
            wide
              ? 'bg-[linear-gradient(90deg,transparent_0%,transparent_50%,rgba(8,5,5,.5)_68%,rgba(8,5,5,.62)_100%),radial-gradient(ellipse_32%_45%_at_77%_50%,rgba(120,14,20,.32),transparent_72%)]'
              : 'bg-[linear-gradient(180deg,transparent_0%,transparent_55%,rgba(8,5,5,.7)_72%,rgba(8,5,5,.85)_100%)]',
          )}
          aria-hidden
        />

        {/* keeps the top bar readable over bright frames */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 h-28 bg-gradient-to-b from-black/60 via-black/20 to-transparent" aria-hidden />
        <Hud />

        <div className="pointer-events-none absolute inset-x-0 top-0 z-30 h-[3px] bg-black/60" aria-hidden>
          <motion.div style={{ scaleX: scrollYProgress }} className="h-full origin-left bg-blood-400" />
        </div>

        {/* scroll prompt */}
        {!intro && !finale && (
          <div className="absolute inset-x-0 bottom-[1.6vh] z-30 flex flex-col items-center pb-[14px]">
            <motion.div style={{ opacity: hint }} className="flex flex-col items-center gap-2 font-display text-[0.7rem] tracking-[0.4em] text-parchment-50 uppercase">
              <span className="relative grid h-10 w-6 place-items-start justify-center rounded-full border-2 border-parchment-200/80 pt-1.5" aria-hidden>
                <motion.span animate={{ y: [0, 10, 0], opacity: [1, 0.2, 1] }} transition={{ duration: 1.6, repeat: Infinity }} className="h-2 w-1 rounded-full bg-blood-400" />
              </span>
              <span>
                <span className="md:hidden">Swipe up</span>
                <span className="hidden md:inline">Scroll</span> to begin
              </span>
            </motion.div>
          </div>
        )}

        {/* title: once the trophy clip has played out, the Cognitia logo lands softly on the film */}
        <AnimatePresence>
          {finale && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className={cn(
                'absolute inset-0 z-20 flex flex-col items-center px-5 text-center max-md:justify-center max-md:py-[min(4rem,12dvh)]',
                wide ? 'md:justify-center md:pt-10 md:pr-[3vw] md:pl-[56vw]' : 'md:justify-end md:pb-[10svh]',
              )}
            >
              <EmblemIntro
                className={cn(
                  'max-md:w-[min(100%,54dvh,460px)]',
                  wide ? 'md:w-[min(38vw,68dvh,580px)]' : 'md:w-[min(88vw,54dvh,460px)]',
                )}
                play={finale}
                soft
              />
              <FinaleButtons />
            </motion.div>
          )}
        </AnimatePresence>

        {/* straight to the events, or skip to the title screen: clear, gold buttons from the moment
            the film is ready until the title screen (phones: a row above the scroll prompt) */}
        <AnimatePresence>
          {!intro && !finale && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ delay: 0.6, duration: 0.6 }}
              className="absolute inset-x-0 bottom-[14svh] z-30 flex justify-center gap-3 px-4 md:inset-x-auto md:right-8 md:bottom-[3svh] md:flex-col md:items-end"
            >
              <Link to="/events" className="btn-ornate is-solid !px-5 !py-2.5 text-[0.72rem] shadow-[0_6px_24px_-6px_rgba(0,0,0,.9)]">
                Enter events <ArrowRight className="size-4" aria-hidden />
              </Link>
              <button
                type="button"
                onClick={skip}
                className="btn-ornate !px-5 !py-2.5 text-[0.72rem] !text-gold-100 !bg-ink-950/75 shadow-[0_6px_24px_-6px_rgba(0,0,0,.9)] backdrop-blur-md"
              >
                Skip intro <ChevronsRight className="size-4 text-gold-300" aria-hidden />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* loading screen: who presents, the logo as it is, and how much has loaded */}
        <AnimatePresence>
          {intro && (
            <motion.div exit={{ opacity: 0, transition: { duration: 1.1, ease: 'easeOut' } }} className="pointer-events-none absolute inset-0 z-50 flex flex-col items-center justify-center bg-ink-950 px-6 text-center">
              <div className="red-smoke opacity-70" aria-hidden />
              <motion.p initial={{ opacity: 0, letterSpacing: '0.9em' }} animate={{ opacity: 1, letterSpacing: '0.5em' }} transition={{ duration: 1.8 }} className="relative font-display text-[clamp(0.7rem,1.1vw,0.95rem)] text-parchment-100 uppercase">
                {FEST.institution}
              </motion.p>
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7, duration: 1 }} className="relative mt-2 font-serif text-lg text-parchment-300 italic">
                presents
              </motion.p>
              <motion.img
                src={IMG.brand.emblem}
                alt="Cognitia"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4, duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
                className="relative mt-7 w-[min(78vw,75dvh,500px)]"
              />
              <p className="relative mt-8 font-display text-[clamp(2rem,4vw,2.8rem)] leading-none text-gold-100 tabular-nums" aria-live="off">
                {Math.round(loadPct)}
                <span className="ml-1 text-[0.45em] text-gold-300">%</span>
              </p>
              <div className="relative mt-4 h-[2px] w-[min(64vw,320px)] overflow-hidden rounded-full bg-parchment-500/20" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(loadPct)} aria-label="Loading Cognitia">
                <div className="h-full rounded-full bg-blood-400 transition-[width] duration-300 ease-out" style={{ width: `${loadPct}%` }} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <ShockwaveLayer rings={rings} />
      </section>
    </div>
  )
}

/** Minimal heads-up display on top of the film: logo, a few links, register. */
function Hud() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    const unlock = lockPageScroll()
    const desktop = window.matchMedia('(min-width: 1024px)')
    const closeOnDesktop = () => { if (desktop.matches) setOpen(false) }
    const closeOnEscape = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    desktop.addEventListener('change', closeOnDesktop)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      unlock()
      desktop.removeEventListener('change', closeOnDesktop)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  return (
    <header className="absolute inset-x-0 top-0 z-30 flex items-center justify-between px-3 pt-3 sm:px-10 sm:pt-5">
      <Link to="/" aria-label="Cognitia home" className="flex min-w-0 items-center gap-3">
        <BrandLogo />
      </Link>
      <nav aria-label="Main" className="hidden items-center gap-7 lg:flex">
        {NAV.map(([l, to]) => (
          <Link key={to} to={to} className="font-body text-[.95rem] font-medium text-parchment-100 transition hover:text-blood-400">
            {l}
          </Link>
        ))}
      </nav>
      <div className="flex shrink-0 items-center gap-0.5 sm:gap-4">
        <CartButton className="border-transparent bg-black/20 backdrop-blur-sm" />
        <Link to={user ? '/profile' : '/login'} aria-label={user ? 'Your profile' : 'Sign in'} className="grid size-11 place-items-center text-parchment-100 hover:text-blood-400">
          <User className="size-5" />
        </Link>
        <button onClick={() => setOpen(true)} className="grid size-11 place-items-center text-parchment-50 lg:hidden" aria-label="Open menu" aria-expanded={open} aria-controls="home-menu">
          <Menu className="size-6" />
        </button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div id="home-menu" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-x-0 top-0 z-[60] flex h-dvh flex-col bg-ink-950/97 px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
            <button onClick={() => setOpen(false)} className="grid size-11 shrink-0 place-items-center self-end text-parchment-50" aria-label="Close menu">
              <X className="size-7" />
            </button>
            <nav className="mt-4 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain px-1" aria-label="Menu">
              {[...NAV, ['Stay & Services', '/stay'], ['Announcements', '/announcements'], ['Results', '/results'], ['Contact', '/contact'], [user ? 'My profile' : 'Sign in', user ? '/profile' : '/login']].map(([l, to]) => (
                <Link key={to} to={to} className="stamp flex min-h-11 items-center text-[clamp(1.45rem,6vw,2.5rem)]" onClick={() => setOpen(false)}>
                  {l}
                </Link>
              ))}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}

/** The fest details and action buttons below the logo. */
function FinaleButtons() {
  const { user } = useAuth()
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 2.5, duration: 0.8, ease: [0.22, 1, 0.36, 1] }} className="relative mt-3 flex flex-col items-center">
      <p className="font-display text-xs tracking-[0.16em] text-gold-100 drop-shadow-[0_2px_10px_rgba(0,0,0,.9)] sm:text-sm">
        LPU's Inter School Techfest
      </p>
      <p className="mt-2 font-display text-[0.7rem] tracking-[0.16em] text-gold-200 drop-shadow-[0_2px_10px_rgba(0,0,0,.9)]">
        {fmtOrdinalDay(FEST.startDate)} to {fmtOrdinalDay(FEST.endDate)} {fmtDate(FEST.endDate, { month: 'long', year: 'numeric' })}
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <Link to="/events" className="btn-ornate is-solid !px-4 !py-3 text-[0.8rem] sm:!px-6">
          Explore events <ArrowRight className="size-3.5" aria-hidden />
        </Link>
        <Link to={user ? '/events' : '/signup'} className="btn-ornate !px-4 !py-3 text-[0.8rem] !bg-ink-950/70 backdrop-blur-sm sm:!px-6">
          Register
        </Link>
      </div>
    </motion.div>
  )
}
