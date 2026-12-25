import { useEffect } from 'react'
import { FEST } from '../config/fest'

/** Sets the page title, description and Open Graph tags for SEO and link sharing. */
export function useDocumentMeta(title: string, description?: string) {
  useEffect(() => {
    const full = title ? `${title} · ${FEST.name} ${FEST.edition}` : `${FEST.name} ${FEST.edition} · ${FEST.tagline}`
    document.title = full
    const desc = description ?? FEST.description
    const set = (attr: 'name' | 'property', key: string, value: string) => {
      let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
      if (!el) {
        el = document.createElement('meta')
        el.setAttribute(attr, key)
        document.head.appendChild(el)
      }
      el.content = value
    }
    set('name', 'description', desc)
    set('property', 'og:title', full)
    set('property', 'og:description', desc)
    set('property', 'og:url', window.location.href)
  }, [title, description])
}
