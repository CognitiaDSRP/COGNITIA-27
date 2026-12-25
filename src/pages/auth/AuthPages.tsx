import { IMG } from '../../config/images'
import { useState, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Check, ShieldAlert } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { displayName, isAdmin, isProfileComplete } from '../../services/account'
import type { CUser } from '../../services/catalyst'
import { useToast } from '../../context/ToastContext'
import { ApiError } from '../../services/catalyst'
import { useDocumentMeta } from '../../hooks/useDocumentMeta'
import { Logo } from '../../components/common/Logo'
import { GoogleSignIn } from '../../components/common/GoogleSignIn'
import { CompleteProfile } from '../../components/common/CompleteProfile'
import { SealRule } from '../../components/common/Phone'
import { cn } from '../../utils/format'

/** Split screen: artwork on the left (wide screens), the form on the right. */
function AuthShell({ title, subtitle, children, footer, step }: { title: string; subtitle?: ReactNode; children: ReactNode; footer?: ReactNode; step?: number }) {
  useDocumentMeta(title)
  return (
    <section className="relative isolate grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden overflow-hidden border-r border-blood-700/45 lg:block">
        {/* the artwork, slowly drifting closer */}
        <motion.img
          src={IMG.brand.signinArt}
          loading="lazy"
          alt=""
          initial={{ scale: 1.12, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ scale: { duration: 14, ease: 'easeOut' }, opacity: { duration: 1.2 } }}
          className="absolute inset-0 h-full w-full object-cover object-[50%_25%]"
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(11,6,6,.55)_0%,rgba(11,6,6,0)_22%,rgba(11,6,6,0)_45%,rgba(11,6,6,.85)_72%,rgba(11,6,6,.97)_100%)]" aria-hidden />
        <div className="absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-ink-950/70 to-transparent" aria-hidden />
        <div className="absolute bottom-16 left-14 max-w-md">
          <p className="text-[0.7rem] font-bold tracking-[0.2em] text-[#ffa3a9] uppercase">Cognitia · LPU · 2027</p>
          <p className="mt-3 font-display text-6xl leading-[0.95] tracking-[0.04em] text-parchment-50 uppercase drop-shadow-[0_4px_20px_rgba(0,0,0,.9)]">Enter the realm</p>
          <p className="mt-4 font-serif text-xl text-parchment-100 italic drop-shadow-[0_2px_10px_rgba(0,0,0,.9)]">One account. Every event, team and stay at the fest.</p>
        </div>
      </div>
      {/* phones: the artwork fills the top of the screen and the form sits on a gold-framed plaque over it */}
      <div className="absolute inset-x-0 top-0 -z-10 h-[60vh] overflow-hidden [mask-image:linear-gradient(180deg,#000_45%,transparent)] md:hidden" aria-hidden>
        <img src={IMG.brand.signinArt} alt="" className="h-full w-full object-cover object-[50%_20%]" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(11,6,6,.45)_0%,rgba(11,6,6,0)_20%,rgba(11,6,6,.1)_55%,#0b0606_100%)]" />
      </div>
      <div className="flex items-center justify-center px-5 pt-28 pb-16 max-md:items-start max-md:px-4 max-md:pt-[30vh]">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className={cn(step === 2 ? 'w-full max-w-xl' : 'w-full max-w-md', 'ph-card md:rounded-2xl md:border md:border-[#66343a] md:bg-[#231619] md:p-8 md:shadow-[0_8px_28px_-16px_#000,inset_0_1px_0_rgb(255_163_169/.06)]')}>
          <div className="mb-8 max-md:hidden lg:hidden">
            <Logo size="md" />
          </div>
          <div className="mb-5 flex justify-center md:hidden">
            <Logo size="sm" />
          </div>
          {step && <SignupSteps step={step} />}
          <h1 className="page-title text-3xl text-gold-300 max-md:hidden">{title}</h1>
          <h1 className="page-title ph-title text-center md:hidden">{title}</h1>
          <SealRule className="mt-3 md:hidden" />
          {subtitle && <p className="mt-2 text-parchment-300 max-md:text-center">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 border-t border-[#a33744]/40 pt-6 text-center text-parchment-300">{footer}</div>}
        </motion.div>
      </div>
    </section>
  )
}

/** 1 Google account, 2 your details, 3 pick events: the sign-up path shown above the form. */
function SignupSteps({ step }: { step: number }) {
  const steps = ['Google account', 'Your details', 'Pick events']
  return (
    <ol className="mb-8 flex items-center gap-2" aria-label="Sign-up steps">
      {steps.map((label, i) => {
        const n = i + 1
        const done = n < step
        const now = n === step
        return (
          <li key={label} className="flex flex-1 items-center gap-2" aria-current={now ? 'step' : undefined}>
            <span
              className={
                'grid size-7 shrink-0 place-items-center rounded-full border text-xs font-semibold ' +
                (done ? 'border-emerald-400/60 bg-emerald-400/15 text-emerald-300' : now ? 'border-blood-400 bg-blood-900/60 text-parchment-50' : 'border-white/15 text-parchment-400')
              }
            >
              {done ? <Check className="size-3.5" aria-hidden /> : n}
            </span>
            <span className={'text-xs sm:text-sm ' + (now ? 'text-parchment-50' : 'text-parchment-400')}>{label}</span>
            {n < steps.length && <span className="h-px flex-1 bg-blood-700/45" aria-hidden />}
          </li>
        )
      })}
    </ol>
  )
}

function FormAlert({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="flex gap-2 border border-blood-500/50 bg-blood-900/40 p-3 text-sm text-blood-200">
      <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  )
}

const safeNext = (n: string | null) => (n && n.startsWith('/') && !n.startsWith('//') ? n : null)
/** Organisers (role "admin" on the backend) land on the admin desk; participants go on to the events. */
const homeFor = (u: CUser, next: string | null) => next ?? (isAdmin(u) ? '/admin' : '/events')
/** Organisers don't register for events, so they skip the phone + college step. */
const ready = (u: CUser) => isAdmin(u) || isProfileComplete(u)

/**
 * One page for both "sign in" and "join": Google creates the account on first sign-in.
 * Step 2 (same page, right after Google): the details form, until it is saved. Then the events.
 */
function AccessPage({ mode }: { mode: 'login' | 'join' }) {
  const { user, loading, signInWithGoogle } = useAuth()
  const [params] = useSearchParams()
  const nav = useNavigate()
  const toast = useToast()
  // read once: during the page transition this page stays on screen for a moment after it has
  // navigated away, and must not re-read the new address (which has no ?next) and redirect again
  const [next] = useState(() => safeNext(params.get('next')))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!loading && user && ready(user)) return <Navigate to={homeFor(user, next)} replace />

  // step 2, straight after Google: the participant's details, on this same page
  if (!loading && user) {
    return (
      <AuthShell step={2} title="Your details" subtitle={`Signed in as ${user.email}. Check your details; events open as soon as you save.`}>
        <CompleteProfile
          submitLabel="Save and pick events"
          onDone={() => {
            toast({ kind: 'success', title: 'You are registered with Cognitia', body: next ? 'Taking you back where you were.' : 'Now pick your events.' })
            nav(next ?? '/events', { replace: true })
          }}
        />
      </AuthShell>
    )
  }

  return (
    <AuthShell
      step={1}
      title={mode === 'join' ? 'Join Cognitia' : 'Sign in'}
      subtitle={mode === 'join' ? 'Create your participant account with Google. It takes a minute.' : 'Use the Google account you joined with.'}
      footer={
        mode === 'join' ? (
          <>Already joined? Use the same button; it signs you in.</>
        ) : (
          <>New here? The same button creates your account.</>
        )
      }
    >
      <div className="space-y-5">
        {error && <FormAlert>{error}</FormAlert>}
        <GoogleSignIn
          busy={busy}
          onToken={async (idToken) => {
            setBusy(true)
            setError(null)
            try {
              const u = await signInWithGoogle(idToken)
              if (ready(u)) {
                toast({ kind: 'success', title: isAdmin(u) ? `Signed in as organiser: ${displayName(u)}` : `Welcome, ${displayName(u)}` })
                nav(homeFor(u, next), { replace: true })
              }
            } catch (e) {
              setError(e instanceof ApiError && e.status === 403 ? 'This account has been deactivated. Contact the Cognitia team.' : e instanceof ApiError ? e.message : 'Could not sign you in. Please try again.')
            } finally {
              setBusy(false)
            }
          }}
        />
        <ul className="space-y-2 border-t border-blood-700/45 pt-5 text-sm text-parchment-400">
          <li>• Your Google name and email are used for your participant profile.</li>
          <li>• Next, on this page: your name, university ID, school, year and phone.</li>
        </ul>
      </div>
    </AuthShell>
  )
}

export const LoginPage = () => <AccessPage mode="login" />
export const SignupPage = () => <AccessPage mode="join" />
