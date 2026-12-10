import type { ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CalendarDays, Home, ShoppingCart, Swords, UserRound } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'
import { isAdmin } from '../../services/account'
import { cn } from '../../utils/format'

/**
 * Phone-only pieces (the layout from the mobile references, in the site's own theme): the page
 * header, a gold hairline and the bottom tab bar. Desktop never renders any of this.
 */

/** A short gold hairline, used under titles on phones. */
export function SealRule({ className }: { className?: string; small?: boolean }) {
  return <span className={cn('ph-rule', className)} aria-hidden />
}

/**
 * Page header on phones: eyebrow, title and one line of intro, centred, in the site's type.
 */
export function PhoneHero({ eyebrow, title, intro, children }: { eyebrow?: string; title: ReactNode; intro?: ReactNode; children?: ReactNode }) {
  return (
    <header className="ph-hero pb-6 md:hidden">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="px-5 text-center">
        {eyebrow && <p className="ph-eyebrow">{eyebrow}</p>}
        <h1 className={cn('page-title ph-title', typeof title === 'string' && title.length > 10 && 'is-long', typeof title === 'string' && title.length > 16 && 'is-longer')}>{title}</h1>
        <SealRule className="mt-4" />
        {intro && <p className="mx-auto mt-4 max-w-md text-[0.95rem] leading-relaxed text-parchment-300">{intro}</p>}
        {children && <div className="mt-5">{children}</div>}
      </motion.div>
    </header>
  )
}

/** Routes where the bottom tab bar stays out of the way (the landing film and the full-screen status pages). */
const NO_TABS = new Set(['/', '/maintenance', '/offline', '/error', '/unauthorized', '/registration-closed'])

/** The bottom tab bar on phones: Home, Events, Schedule, Cart and Profile; the open tab is gold with a short line above it. */
export function MobileTabBar({ path }: { path: string }) {
  const { count } = useCart()
  const { user } = useAuth()
  const { pathname } = useLocation()
  if (NO_TABS.has(path)) return null
  const tabs = [
    { to: '/', label: 'Home', icon: Home, end: true },
    { to: '/events', label: 'Events', icon: Swords },
    { to: '/schedule', label: 'Schedule', icon: CalendarDays },
    { to: '/cart', label: 'Cart', icon: ShoppingCart, badge: count },
    { to: user ? (isAdmin(user) ? '/admin' : '/profile') : '/login', label: user ? 'Profile' : 'Sign in', icon: UserRound, also: ['/profile', '/admin', '/login', '/signup', '/join'] },
  ]
  return (
    <nav aria-label="Quick links" className="ph-tabbar md:hidden">
      <ul className="grid grid-cols-5">
        {tabs.map((t) => {
          const active = t.end ? pathname === t.to : pathname.startsWith(t.to) || !!t.also?.includes(pathname)
          const Icon = t.icon
          return (
            <li key={t.label} className="relative">
              <NavLink to={t.to} end={t.end} aria-current={active ? 'page' : undefined} className={cn('ph-tab', active && 'is-active')}>
                {active && <motion.span layoutId="ph-tab-plaque" className="ph-tab-plaque" transition={{ type: 'spring', stiffness: 420, damping: 34 }} aria-hidden />}
                <span className="relative">
                  <Icon className="size-[22px]" strokeWidth={1.6} aria-hidden />
                  {!!t.badge && <span className="ph-badge">{t.badge}</span>}
                </span>
                <span className="relative text-[0.68rem] tracking-wide">{t.label}</span>
              </NavLink>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
