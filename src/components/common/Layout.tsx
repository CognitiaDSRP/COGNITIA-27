import { Suspense, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useOutlet } from 'react-router-dom'
import { WifiOff } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import { Navbar } from './Navbar'
import { Footer } from './Footer'
import { CartDrawer } from '../cart/Cart'
import { useOnline } from '../../hooks/useOnline'
import { CursorGlow, ScrollProgress } from './Motion'
import { Door } from './MetalDoors'
import { IMG } from '../../config/images'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { isAdmin, isProfileComplete } from '../../services/account'
import { MobileTabBar } from './Phone'

export function PageFallback() {
  return (
    <div className="container-x pt-32" aria-busy="true" aria-label="Loading page">
      <div className="skeleton mb-4 h-10 w-64" />
      <div className="skeleton mb-10 h-5 w-96 max-w-full" />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="skeleton h-72" />
        ))}
      </div>
    </div>
  )
}

function ScrollManager() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1))
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: 'smooth' }), 1400)
        return
      }
    }
    // scrolling to the top happens behind the closed doors (see useDoorTransition)
  }, [pathname, hash])
  return null
}

/** pages a signed-in participant can open before finishing their profile */
const OPEN_BEFORE_ONBOARDING = new Set(['/login', '/signup', '/join', '/unauthorized', '/error', '/offline', '/maintenance'])

/**
 * Onboarding gate: a signed-in participant whose profile is not finished (name, university ID,
 * school, phone) is sent to the details step of sign-up, and the rest of the site opens once it is saved.
 */
function OnboardingGate() {
  const { user, loading } = useAuth()
  const { pathname, search } = useLocation()
  const nav = useNavigate()
  const toast = useToast()
  const blocked = !loading && !!user && !isAdmin(user) && !isProfileComplete(user) && !OPEN_BEFORE_ONBOARDING.has(pathname)
  useEffect(() => {
    if (!blocked) return
    toast({ kind: 'info', title: 'One more step', body: 'Fill in your details, then the whole site opens up.' })
    // keep the query too (?e=ID opens an event), so after the details step they land back on that event
    nav(`/join?next=${encodeURIComponent(pathname + search)}`, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocked, pathname])
  return null
}

type Phase = 'idle' | 'closing' | 'opening'

/**
 * Page transition: two brushed-metal doors slide shut from left and right, meet with a jolt,
 * and part again on the new page. The old page stays on screen (frozen outlet) until the doors
 * have closed, so the swap is never visible.
 */
function useDoorTransition() {
  const location = useLocation()
  const outlet = useOutlet()
  const reduce = useReducedMotion()
  const [shown, setShown] = useState({ key: location.pathname, el: outlet })
  const [phase, setPhase] = useState<Phase>('idle')
  // have the door emblem decoded before the first transition
  useEffect(() => {
    const im = new Image()
    im.src = IMG.brand.doorEmblem
    im.decode?.().catch(() => {})
  }, [])
  const latest = useRef({ key: location.pathname, el: outlet })
  latest.current = { key: location.pathname, el: outlet }

  useEffect(() => {
    if (location.pathname === shown.key) {
      // same page (hash or search change): just keep it fresh
      setShown({ key: location.pathname, el: outlet })
      return
    }
    if (reduce) {
      setShown(latest.current)
      window.scrollTo({ top: 0, behavior: 'instant' })
      return
    }
    if (phase === 'idle') setPhase('closing')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, location.search])

  const onClosed = () => {
    setShown(latest.current)
    window.scrollTo({ top: 0, behavior: 'instant' })
    setTimeout(() => setPhase('opening'), 320)
  }
  const onOpened = () => setPhase('idle')
  return { shown, phase, onClosed, onOpened }
}

function Doors({ phase, onClosed, onOpened }: { phase: Phase; onClosed: () => void; onOpened: () => void }) {
  if (phase === 'idle') return null
  const closed = { x: '0%' }
  return (
    <div className="pointer-events-auto fixed inset-0 z-[85]" aria-hidden>
      <motion.div
        className="absolute inset-0"
        initial={{ x: '-100%' }}
        animate={phase === 'closing' ? closed : { x: '-100%' }}
        transition={phase === 'closing' ? { duration: 0.75, ease: [0.7, 0, 0.84, 0] } : { duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
        onAnimationComplete={() => (phase === 'closing' ? onClosed() : onOpened())}
      >
        <Door side="left" />
      </motion.div>
      <motion.div
        className="absolute inset-0"
        initial={{ x: '100%' }}
        animate={phase === 'closing' ? closed : { x: '100%' }}
        transition={phase === 'closing' ? { duration: 0.75, ease: [0.7, 0, 0.84, 0] } : { duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
      >
        <Door side="right" />
      </motion.div>
      {/* the moment they meet: a jolt and a thin line of light down the seam */}
      {phase === 'opening' && (
        <motion.div
          className="absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 bg-gradient-to-b from-transparent via-amber-100 to-transparent"
          initial={{ opacity: 0.9, scaleX: 3 }}
          animate={{ opacity: 0, scaleX: 1 }}
          transition={{ duration: 0.5 }}
        />
      )}
    </div>
  )
}

export function Layout() {
  const online = useOnline()
  // the landing page is a full-screen experience without site chrome
  const { shown, phase, onClosed, onOpened } = useDoorTransition()
  // chrome follows the page that is actually on screen (it changes behind the closed doors)
  const home = shown.key === '/'
  // phones get a tab bar along the bottom; the class makes room for it (footer, stopwatch, toasts)
  useEffect(() => {
    document.body.classList.toggle('has-tabbar', !home)
  }, [home])
  return (
    <>
      <ScrollManager />
      <OnboardingGate />
      <CursorGlow />
      {!home && <ScrollProgress />}
      {!home && <Navbar />}
      {!online && (
        <div role="status" className="fixed inset-x-0 top-16 z-40 flex items-center justify-center gap-2 bg-blood-800 px-4 py-2 text-sm text-parchment-50 sm:top-20">
          <WifiOff className="size-4" aria-hidden /> You are offline. Some content may be out of date.
        </div>
      )}
      <main id="main" tabIndex={-1} className="min-h-[70vh] outline-none">
        <Suspense fallback={<PageFallback />}>{shown.el}</Suspense>
      </main>
      {!home && <Footer />}
      <MobileTabBar path={shown.key} />
      <CartDrawer />
      <Doors phase={phase} onClosed={onClosed} onOpened={onOpened} />
    </>
  )
}
