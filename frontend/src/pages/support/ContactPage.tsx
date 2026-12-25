import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { CheckCircle2, HelpCircle, Mail, MapPin, Phone, Wrench } from 'lucide-react'
import { FEST } from '../../config/fest'
import { useAuth } from '../../context/AuthContext'
import { displayName } from '../../services/account'
import { useDocumentMeta } from '../../hooks/useDocumentMeta'
import { FieldError, PageHeader, Spinner } from '../../components/common/UI'

const schema = z.object({
  name: z.string().trim().min(2, 'Enter your name'),
  email: z.email('Enter a valid email'),
  topic: z.enum(['registration', 'technical', 'event', 'sponsorship', 'other'], { error: 'Choose a topic' }),
  regId: z.string().trim().optional(),
  message: z.string().trim().min(20, 'Tell us a little more (at least 20 characters)').max(2000),
})
type Form = z.infer<typeof schema>

export default function ContactPage() {
  useDocumentMeta('Contact & Support', 'Get help with registration, technical issues or events at Cognitia.')
  const { user } = useAuth()
  const [ticket, setTicket] = useState<string | null>(null)
  const { register, handleSubmit, formState, reset } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { name: user ? displayName(user) : '', email: user?.email ?? '' },
  })
  const { errors, isSubmitting } = formState

  // No support endpoint on the backend yet: hand the message to the visitor's mail app.
  const onSubmit = handleSubmit((v) => {
    const subject = `[Cognitia · ${v.topic}] ${v.name}`
    const body = `${v.message}

${v.regId ? `Event: ${v.regId}
` : ''}From: ${v.name} <${v.email}>${user ? ` (participant #${user.id})` : ''}`
    const recipient = v.topic === 'sponsorship' ? FEST.contact.sponsorEmail : FEST.contact.email
    window.location.href = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    setTicket(v.email)
    reset()
  })

  const help = [
    [HelpCircle, 'Registration help', 'Trouble registering, adding teammates or seeing your status.'],
    [Wrench, 'Technical support', 'Sign-in or website problems.'],
    [Mail, 'Event coordinators', 'Rules and format questions go to the coordinator listed on each event page.'],
  ] as const

  return (
    <>
      <PageHeader crumbs={[{ label: 'Contact & Support' }]} title="Contact & Support" intro="We usually reply within one working day. During the fest, visit the help desk at the Royal Gate." />
      <div className="container-x grid gap-10 py-12 lg:grid-cols-[1fr_1.3fr]">
        <div className="space-y-4">
          {help.map(([Icon, t, b]) => (
            <div key={t} className="flex gap-4 border border-blood-700/45 bg-ink-900/60 p-5">
              <Icon className="size-6 shrink-0 text-gold-400" aria-hidden />
              <div>
                <h2 className="text-lg font-bold">{t}</h2>
                <p className="text-sm text-parchment-300">{b}</p>
              </div>
            </div>
          ))}
          <div className="space-y-3 border border-blood-700/45 bg-ink-900/60 p-5 text-parchment-200">
            <a href={`mailto:${FEST.contact.email}`} className="flex items-center gap-3 hover:text-parchment-50"><Mail className="size-4 text-gold-400" aria-hidden /> {FEST.contact.email}</a>
            <a href={`tel:${FEST.contact.phone.replace(/\s/g, '')}`} className="flex items-center gap-3 hover:text-parchment-50"><Phone className="size-4 text-gold-400" aria-hidden /> {FEST.contact.phone}</a>
            <a href={FEST.mapLink} target="_blank" rel="noreferrer" className="flex items-center gap-3 hover:text-parchment-50"><MapPin className="size-4 text-gold-400" aria-hidden /> {FEST.venue}</a>
          </div>
          <p className="text-sm text-parchment-400">Looking for quick answers? See the <Link to="/about#faqs" className="text-gold-300 underline">FAQs</Link>.</p>
        </div>

        <div className="border border-blood-700/45 bg-ink-900/70 p-6 sm:p-8">
          {ticket ? (
            <div className="py-10 text-center" role="status">
              <CheckCircle2 className="mx-auto size-14 text-emerald-300" aria-hidden />
              <h2 className="mt-4 text-2xl font-normal">Your email is ready</h2>
              <p className="mt-2 text-parchment-300">Your mail app opened with the message filled in. Press send there, and we'll reply to <strong className="text-parchment-50">{ticket}</strong>.</p>
              <button onClick={() => setTicket(null)} className="btn btn-ghost mt-6">Send another message</button>
            </div>
          ) : (
            <form onSubmit={onSubmit} noValidate className="space-y-5">
              <h2 className="text-3xl font-normal">Send us a message</h2>
              {errors.root && <p role="alert" className="rounded-md border border-blood-500/50 bg-blood-900/40 p-3 text-sm text-blood-300">{errors.root.message}</p>}
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="c-name" className="label">Name</label>
                  <input id="c-name" className="field" autoComplete="name" aria-invalid={!!errors.name} aria-describedby="c-name-err" {...register('name')} />
                  <FieldError id="c-name-err" message={errors.name?.message} />
                </div>
                <div>
                  <label htmlFor="c-email" className="label">Email</label>
                  <input id="c-email" type="email" className="field" autoComplete="email" aria-invalid={!!errors.email} aria-describedby="c-email-err" {...register('email')} />
                  <FieldError id="c-email-err" message={errors.email?.message} />
                </div>
                <div>
                  <label htmlFor="c-topic" className="label">Topic</label>
                  <select id="c-topic" className="field" defaultValue="" aria-invalid={!!errors.topic} aria-describedby="c-topic-err" {...register('topic')}>
                    <option value="" disabled>Choose a topic</option>
                    <option value="registration">Registration help</option>
                    <option value="technical">Technical support</option>
                    <option value="event">Event question</option>
                    <option value="sponsorship">Sponsorship</option>
                    <option value="other">Something else</option>
                  </select>
                  <FieldError id="c-topic-err" message={errors.topic?.message} />
                </div>
                <div>
                  <label htmlFor="c-reg" className="label">Event <span className="font-normal text-parchment-400">(optional)</span></label>
                  <input id="c-reg" className="field" placeholder="e.g. Resurgence (hackathon)" {...register('regId')} />
                </div>
              </div>
              <div>
                <label htmlFor="c-msg" className="label">Message</label>
                <textarea id="c-msg" rows={6} className="field resize-y" aria-invalid={!!errors.message} aria-describedby="c-msg-err" {...register('message')} />
                <FieldError id="c-msg-err" message={errors.message?.message} />
              </div>
              <button type="submit" disabled={isSubmitting} className="btn-ornate is-solid w-full sm:w-auto">
                {isSubmitting ? <Spinner /> : null} Write the email
              </button>
            </form>
          )}
        </div>
      </div>
    </>
  )
}
