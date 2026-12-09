import { Link } from 'react-router-dom'
import { Mail, MapPin, Phone } from 'lucide-react'
import { Instagram, Linkedin, Youtube } from './SocialIcons'
import { FEST } from '../../config/fest'
import { FloatingStopwatch } from './FloatingStopwatch'
import { Logo } from './Logo'

/** A quiet footer: the brand, the same five pages as the nav bar, and how to reach us. */
export function Footer() {
  const links = [
    ['Events', '/events'],
    ['Schedule', '/schedule'],
    ['Sponsors', '/sponsors'],
    ['Gallery', '/gallery'],
    ['About', '/about'],
  ]

  return (
    <footer className="relative mt-16 border-t border-blood-700/35 bg-ink-950">
      <div className="container-x grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1.2fr]">
        <div>
          <Logo size="md" />
          <p className="mt-4 max-w-sm text-sm text-parchment-400">The inter-school techfest of {FEST.institution}, organised by {FEST.organiser}.</p>
          <FloatingStopwatch />
        </div>
        <ul className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
          {links.map(([label, to]) => (
            <li key={to}>
              <Link to={to} className="text-parchment-300 transition hover:text-gold-100">
                {label}
              </Link>
            </li>
          ))}
        </ul>
        <ul className="space-y-2 text-sm text-parchment-300">
          <li className="flex items-start gap-2">
            <MapPin className="mt-0.5 size-4 shrink-0 text-gold-400" aria-hidden />
            <a href={FEST.mapLink} target="_blank" rel="noreferrer" className="hover:text-gold-200">
              {FEST.venue}
            </a>
          </li>
          <li className="flex items-center gap-2">
            <Mail className="size-4 text-gold-400" aria-hidden />
            <a href={`mailto:${FEST.contact.email}`} className="hover:text-gold-200">
              {FEST.contact.email}
            </a>
          </li>
          <li className="flex items-center gap-2">
            <Phone className="size-4 text-gold-400" aria-hidden />
            <a href={`tel:${FEST.contact.phone.replace(/\s/g, '')}`} className="hover:text-gold-200">
              {FEST.contact.phone}
            </a>
          </li>
        </ul>
      </div>
      <div className="border-t border-blood-700/30">
        <div className="container-x flex flex-col items-center justify-between gap-4 py-6 text-sm text-parchment-400 sm:flex-row">
          <p>
            © {FEST.edition} {FEST.name} · {FEST.organiser}, {FEST.shortInstitution}. All rights reserved.
          </p>
          <div className="flex gap-2">
            {[
              [Instagram, FEST.social.instagram, 'Instagram'],
              [Linkedin, FEST.social.linkedin, 'LinkedIn'],
              [Youtube, FEST.social.youtube, 'YouTube'],
            ].map(([Icon, href, label]) => {
              const I = Icon as typeof Instagram
              return (
                <a key={label as string} href={href as string} target="_blank" rel="noreferrer" aria-label={`Cognitia on ${label}`} className="grid size-9 place-items-center rounded-full border border-blood-700/50 text-gold-300 transition hover:border-blood-500/70 hover:text-gold-100">
                  <I className="size-4" />
                </a>
              )
            })}
          </div>
        </div>
      </div>
    </footer>
  )
}
