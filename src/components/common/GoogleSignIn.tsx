import { useEffect, useRef, useState } from 'react'
import { Spinner } from './UI'

import { API_URL } from '../../services/catalyst'

/**
 * The Google OAuth Web client ID must be the one the backend verifies tokens against, so it is
 * read from the backend (GET /auth/config). VITE_GOOGLE_CLIENT_ID can override it.
 */
const DEFAULT_CLIENT_ID = '821200957004-7j0k7goh8c6n3g21lsqsmp2lvv93kk43.apps.googleusercontent.com'
const ENV_CLIENT_ID = ((import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) || DEFAULT_CLIENT_ID)
  .trim()
  .replace(/^['"]|['"]$/g, '')
let clientIdPromise: Promise<string> | null = null
function getClientId(): Promise<string> {
  if (ENV_CLIENT_ID) return Promise.resolve(ENV_CLIENT_ID)
  clientIdPromise ??= fetch(`${API_URL}/auth/config`)
    .then((r) => (r.ok ? r.json() : null))
    .then((j: { google_client_id?: string } | null) => j?.google_client_id ?? '')
    .catch(() => '')
  return clientIdPromise
}

interface Gsi {
  accounts: {
    id: {
      initialize: (o: { client_id: string; callback: (r: { credential: string }) => void }) => void
      renderButton: (el: HTMLElement, o: Record<string, unknown>) => void
    }
  }
}
declare global {
  interface Window {
    google?: Gsi
  }
}

let loading: Promise<void> | null = null
function loadGsi() {
  if (window.google?.accounts?.id) return Promise.resolve()
  loading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script')
    s.src = 'https://accounts.google.com/gsi/client'
    s.async = true
    s.onload = () => resolve()
    s.onerror = () => {
      loading = null
      reject(new Error('Could not load Google sign-in'))
    }
    document.head.appendChild(s)
  })
  return loading
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}

/**
 * One "Continue with Google" button. With a client ID configured it is Google's own button
 * (Google Identity Services), which hands back an ID token. Without one, the same button explains
 * that sign-in isn't configured.
 */
export function GoogleSignIn({ onToken, busy }: { onToken: (idToken: string) => void; busy?: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)
  const [note, setNote] = useState(false)
  const [clientId, setClientId] = useState<string | null>(ENV_CLIENT_ID || null)
  const cb = useRef(onToken)
  useEffect(() => {
    cb.current = onToken
  })

  useEffect(() => {
    let gone = false
    getClientId().then((id) => !gone && setClientId(id))
    return () => {
      gone = true
    }
  }, [])

  useEffect(() => {
    if (!clientId) return
    let gone = false
    let observer: ResizeObserver | undefined
    loadGsi()
      .then(() => {
        const target = box.current
        const google = window.google?.accounts.id
        if (gone || !target || !google) return
        google.initialize({ client_id: clientId, callback: (r) => cb.current(r.credential) })
        let renderedWidth = 0
        const render = () => {
          const width = Math.min(400, target.clientWidth)
          if (!width || width === renderedWidth) return
          renderedWidth = width
          target.replaceChildren()
          google.renderButton(target, {
            type: 'standard',
            theme: 'filled_black',
            size: 'large',
            shape: 'rectangular',
            text: 'continue_with',
            logo_alignment: 'left',
            width,
          })
        }
        render()
        observer = new ResizeObserver(render)
        observer.observe(target)
      })
      .catch(() => { if (!gone) setFailed(true) })
    return () => {
      gone = true
      observer?.disconnect()
    }
  }, [clientId])

  if (clientId === null) {
    return (
      <div className="flex h-11 items-center justify-center border border-blood-700/55">
        <Spinner />
      </div>
    )
  }

  if (clientId && !failed) {
    return (
      <div className="relative">
        <div ref={box} className="flex min-h-11 min-w-0 w-full justify-center [color-scheme:light]" />
        {busy && (
          <div className="absolute inset-0 grid place-items-center bg-ink-950/80">
            <Spinner />
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        disabled={busy}
        onClick={() => setNote(true)}
        className="flex w-full items-center justify-center gap-3 border border-parchment-50/25 bg-ink-900 px-5 py-3 font-medium text-parchment-50 transition hover:border-parchment-50/60 hover:bg-ink-800"
      >
        {busy ? <Spinner /> : <GoogleMark />} Continue with Google
      </button>
      {(note || failed) && (
        <p role="alert" className="border border-blood-500/50 bg-blood-900/40 p-3 text-sm text-blood-200">
          {failed ? "Google sign-in couldn't load. Check your connection or ad-blocker, then reload." : "Google sign-in isn't switched on for this site yet. Please try again later."}
        </p>
      )}
    </div>
  )
}
