import { Mail, MapPin, Phone } from 'lucide-react'
import { FEST } from '../../config/fest'
import RidgelineDitherFooter, { type RidgelineColumn, type RidgelineSocial } from '../ui/ridgeline-dither-footer'
import { FloatingStopwatch } from './FloatingStopwatch'
import { BrandLogo } from './Logo'

const columns: RidgelineColumn[] = [
  {
    title: 'Explore',
    links: [
      { label: 'Events', href: '/events' },
      { label: 'Schedule', href: '/schedule' },
      { label: 'Sponsors', href: '/sponsors' },
      { label: 'Gallery', href: '/gallery' },
      { label: 'About', href: '/about' },
    ],
  },
  {
    title: 'Contact',
    links: [
      { label: FEST.venue, href: FEST.mapLink, icon: <MapPin aria-hidden />, newTab: true },
      { label: FEST.contact.email, href: `mailto:${FEST.contact.email}`, icon: <Mail aria-hidden /> },
      { label: FEST.contact.phone, href: `tel:${FEST.contact.phone.replace(/\s/g, '')}`, icon: <Phone aria-hidden /> },
    ],
  },
]

const socials: RidgelineSocial[] = [
  { icon: 'instagram', href: FEST.social.instagram, label: 'Cognitia on Instagram' },
  { icon: 'whatsapp', href: FEST.social.whatsapp, label: 'Join the Cognitia WhatsApp group' },
  { icon: 'linkedin', href: FEST.social.linkedin, label: 'Cognitia on LinkedIn' },
  { icon: 'youtube', href: FEST.social.youtube, label: 'Cognitia on YouTube' },
]

export function Footer() {
  return (
    <RidgelineDitherFooter
      className="site-footer mt-16"
      name={FEST.name}
      brandHref="/"
      logo={<BrandLogo className="w-[min(76vw,21rem)]" />}
      brandExtra={<FloatingStopwatch />}
      tagline="Organised by Department Of Student Research &amp; Project, Sudent Welfare Wing, Lovely Professional University"
      columns={columns}
      socials={socials}
      copyright={`© ${FEST.edition} ${FEST.name} · ${FEST.organiser}, ${FEST.shortInstitution}. All rights reserved.`}
      copyrightColumn="Contact"
      credit={null}
      preset="night"
      palette={{
        paper: '#0b0606',
        ink: '#f6ead2',
        muted: '#b5a48a',
        line: '#3d2427',
        tones: ['#0b0606', '#211114', '#3c1c24', '#673039', '#b77762', '#d9a477', '#f0c873'],
      }}
      fontFamily="var(--font-body)"
      monoFamily="var(--font-display)"
      maxWidth="1200px"
      height="600px"
      sceneMinHeight="250px"
      seed={23}
      ridges={7}
      pixel={3}
    />
  )
}
