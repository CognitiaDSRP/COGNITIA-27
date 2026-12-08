import { useSyncExternalStore } from 'react'

/** Phone layout: screens narrower than Tailwind's `md` breakpoint (768px). Desktop and tablets keep their layout. */
const QUERY = '(max-width: 767.98px)'

const subscribe = (cb: () => void) => {
  const m = window.matchMedia(QUERY)
  m.addEventListener('change', cb)
  return () => m.removeEventListener('change', cb)
}

export function usePhone() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => false)
}
