let locks = 0

/** Keep the page locked until the last open menu or dialog closes. */
export function lockPageScroll() {
  const root = document.documentElement
  locks += 1
  root.classList.add('page-scroll-locked')

  return () => {
    locks -= 1
    if (locks === 0) root.classList.remove('page-scroll-locked')
  }
}
