import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Menu, UserRound, X } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { displayName, isAdmin } from '../../services/account'
import { cn } from '../../utils/format'
import { lockPageScroll } from '../../utils/scrollLock'
import { BrandLogo } from './Logo'
import { CartButton } from '../cart/Cart'

/** The only pages in the bar, in this order. The logo (top left) is the way back to the landing page. */
const NAV_LINKS = [
  { to: '/events', label: 'Events' },
  { to: '/schedule', label: 'Schedule' },
  { to: '/sponsors', label: 'Sponsors' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/about', label: 'About' },
]

/** Extra pages available from the compact navigation menu. */
const MORE_LINKS = [
  { to: '/stay', label: 'Stay & Services' },
  { to: '/announcements', label: 'Announcements' },
  { to: '/results', label: 'Results' },
  { to: '/contact', label: 'Contact & Support' },
]

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('') || '?'

/** One profile control: the person's initials when signed in, a single "Sign in" (Google) when not. */
function ProfileButton() {
  const { user, loading } = useAuth()
  if (loading) return <span className="size-10" aria-hidden />
  if (!user)
    return (
      <Link to="/login" aria-label="Sign in" className="inline-flex h-10 items-center gap-2 rounded-full border border-blood-500/40 px-3 text-[0.72rem] font-semibold tracking-[0.18em] whitespace-nowrap text-gold-200 uppercase transition hover:border-blood-500/70 hover:bg-blood-900/50 sm:px-4">
        <UserRound className="size-4" aria-hidden /> <span className="hidden sm:inline">Sign in</span>
      </Link>
    )
  const name = displayName(user)
  return (
    <Link
      to={isAdmin(user) ? '/admin' : '/profile'}
      aria-label={`${name}: your profile`}
      title={name}
      className="grid size-10 place-items-center rounded-full border border-gold-400/60 bg-gold-400/10 font-display text-sm text-gold-100 transition hover:border-blood-500/70 hover:bg-gold-400/20"
    >
      {initials(name)}
    </Link>
  )
}

export function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const overPicture = pathname === '/gallery'

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close the mobile menu on navigation.
  const [lastPath, setLastPath] = useState(pathname)
  if (lastPath !== pathname) {
    setLastPath(pathname)
    setOpen(false)
  }

  useEffect(() => {
    if (!open) return
    const unlock = lockPageScroll()
    const desktop = window.matchMedia('(min-width: 1024px)')
    const closeOnDesktop = () => { if (desktop.matches) setOpen(false) }
    const closeOnEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('[aria-modal="true"]')) setOpen(false)
    }
    desktop.addEventListener('change', closeOnDesktop)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      unlock()
      desktop.removeEventListener('change', closeOnDesktop)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 transition-colors duration-300',
        open ? 'z-[65]' : 'z-50',
        // the gallery keeps its picture behind the bar: only a soft shade at the very top, never a solid bar
        overPicture ? cn(open ? 'bg-ink-950' : 'bg-gradient-to-b from-black/70 via-black/30 to-transparent', '[text-shadow:0_1px_6px_rgba(0,0,0,.9)]') : scrolled || open ? 'border-b border-blood-700/35 bg-ink-950/95' : 'bg-gradient-to-b from-ink-950/80 to-transparent',
      )}
    >
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[70] focus:rounded focus:bg-gold-300 focus:px-3 focus:py-2 focus:text-ink-950">
        Skip to content
      </a>
      {/* phones: menu on the left, the gold emblem in the middle, the cart on the right */}
      <nav className={cn('relative grid h-14 grid-cols-[2.75rem_1fr_2.75rem] items-center px-3 md:hidden', !open && 'border-b border-blood-700/35 bg-ink-950/95')} aria-label="Main">
        <button
          className="grid size-11 place-items-center rounded-full border border-blood-700/50 text-gold-200"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? 'Close menu' : 'Open menu'}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
        <Link to="/" aria-label="Cognitia: back to the opening" className="flex justify-center">
          <BrandLogo />
        </Link>
        <CartButton className="justify-self-end" />
      </nav>
      <nav className="mx-auto hidden h-16 w-full max-w-[1400px] grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 sm:px-8 md:grid" aria-label="Main">
        <Link to="/" aria-label="Cognitia: back to the opening" className="flex shrink-0 items-center justify-self-start">
          <BrandLogo />
        </Link>

        <ul className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((l) => (
            <li key={l.to}>
              <NavLink
                to={l.to}
                className={({ isActive }) =>
                  cn('relative block px-4 py-2 text-[0.95rem] font-medium transition-colors', isActive ? 'text-gold-300' : 'text-parchment-300 hover:text-parchment-50')
                }
              >
                {({ isActive }) => (
                  <>
                    {l.label}
                    {isActive && <motion.span layoutId="nav-underline" className="absolute inset-x-4 -bottom-0.5 h-px bg-gold-400" aria-hidden />}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-3 justify-self-end">
          <CartButton />
          <ProfileButton />
          <button
            className="grid size-10 place-items-center rounded-full border border-blood-700/50 text-gold-200 lg:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? 'Close menu' : 'Open menu'}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.nav id="mobile-nav" aria-label="More pages" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-[calc(100dvh-3.5rem-1px)] overflow-y-auto overscroll-contain bg-ink-950 md:h-[calc(100dvh-4rem-1px)] lg:hidden">
            <ul className="flex flex-col px-6 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              {NAV_LINKS.map((l, i) => (
                <motion.li key={l.to} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}>
                  <NavLink to={l.to} onClick={() => setOpen(false)} className={({ isActive }) => cn('block border-b border-blood-700/30 py-4 font-display text-xl tracking-[0.12em] uppercase', isActive ? 'text-gold-300' : 'text-parchment-200')}>
                    {l.label}
                  </NavLink>
                </motion.li>
              ))}
              {MORE_LINKS.map((l, i) => (
                <motion.li key={l.to} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: (NAV_LINKS.length + i) * 0.04 }}>
                  <NavLink to={l.to} onClick={() => setOpen(false)} className={({ isActive }) => cn('block border-b border-blood-700/30 py-4 font-display text-xl tracking-[0.12em] uppercase', isActive ? 'text-gold-300' : 'text-parchment-200')}>
                    {l.label}
                  </NavLink>
                </motion.li>
              ))}
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}
