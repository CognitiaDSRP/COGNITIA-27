import { IMG } from '../../config/images'
import { cn } from '../../utils/format'

export function BrandLogo({ className = 'w-40 sm:w-52 md:w-60' }: { className?: string }) {
  return <img src={IMG.brand.webLogo} alt="Cognitia" width={1920} height={348} className={cn('block h-auto max-w-full', className)} />
}

/** The "O" of the wordmark: a thin ring pierced by a four-point star. */
export function StarO({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <circle cx="50" cy="50" r="43" fill="none" stroke="currentColor" strokeWidth="6.5" />
      <path d="M50 10 55 50 50 90 45 50Z" fill="currentColor" />
      <path d="M33 50 50 46.5 67 50 50 53.5Z" fill="currentColor" />
      <circle cx="50" cy="50" r="3" fill="var(--color-blood-400)" />
    </svg>
  )
}

/** Small vertical star-dagger used beside the wordmark in the navbar. */
export function DaggerStar({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 60" className={className} aria-hidden>
      <path d="M12 0 14.5 30 12 60 9.5 30Z" fill="currentColor" />
      <path d="M2 30 12 27.5 22 30 12 32.5Z" fill="currentColor" />
      <circle cx="12" cy="30" r="1.6" fill="var(--color-blood-400)" />
    </svg>
  )
}

/** The COGNITIA wordmark, typeset in code so it stays sharp at every size. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span role="img" aria-label="Cognitia" className={cn('inline-flex items-center font-deco leading-none font-normal tracking-[0.025em] text-parchment-50 uppercase', className)}>
      <span aria-hidden>C</span>
      <StarO className="mx-[0.02em] h-[0.8em] w-[0.8em] drop-shadow-[0_0_12px_rgba(220,65,72,.35)]" />
      <span aria-hidden>gnitia</span>
    </span>
  )
}

/** Compact wordmark for the sign-in form. */
export function Logo({ size = 'md', className }: { size?: 'sm' | 'md' | 'lg' | 'xl'; className?: string }) {
  const text = { sm: 'text-xl', md: 'text-2xl', lg: 'text-4xl', xl: 'text-[clamp(3rem,9vw,7.5rem)]' }[size]
  return (
    <span className={cn('inline-flex items-center gap-3', className)}>
      {size !== 'xl' && <DaggerStar className="h-[1.9em] w-auto text-parchment-50" />}
      <Wordmark className={text} />
    </span>
  )
}
