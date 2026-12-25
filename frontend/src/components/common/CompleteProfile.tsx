import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ChevronDown, Lock } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { accountService, displayName, SCHOOLS, yearLabel, YEARS } from '../../services/account'
import { ApiError, type CUser } from '../../services/catalyst'
import { FieldError, Spinner } from './UI'

const schema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, 'Enter your full name.')
    .max(150)
    .regex(/^[\p{L}][\p{L} .'-]*$/u, 'Use letters only.'),
  university_id: z
    .string()
    .trim()
    .min(3, 'Enter your university ID.')
    .max(40)
    .regex(/^[A-Za-z0-9-]+$/, 'Letters, digits and dashes only.'),
  // one of the listed schools, or the school already saved from an older list
  school: z.string().trim().min(1, 'Pick your school.'),
  year: z.coerce.number({ message: 'Pick your year.' }).int().min(1, 'Pick your year.').max(5, 'Pick your year.'),
  phone_number: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, ''))
    .pipe(z.string().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit Indian mobile number.')),
})

/**
 * Onboarding / edit form: email is locked to the Google account; the name comes pre-filled from
 * Google and can be corrected; university ID, school (dropdown) and phone are required.
 */
export function CompleteProfile({ onDone, submitLabel = 'Save and continue' }: { onDone?: (u: CUser) => void; submitLabel?: string }) {
  const { user, setUser } = useAuth()
  const saved = user?.school_name?.trim() ?? ''
  // a school saved from an older list stays selectable, so editing other details doesn't force a new pick
  const schools: readonly string[] = saved && !(SCHOOLS as readonly string[]).includes(saved) ? [saved, ...SCHOOLS] : SCHOOLS
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    values: {
      full_name: user ? displayName({ first_name: user.first_name, last_name: user.last_name }) : '',
      university_id: user?.university_id ?? '',
      school: saved,
      year: (user?.year_of_study ?? '') as unknown as number,
      phone_number: user?.phone_number ?? '',
    },
  })

  return (
    <form
      noValidate
      className="grid gap-x-5 gap-y-5 sm:grid-cols-2"
      onSubmit={handleSubmit(async (v) => {
        try {
          const u = await accountService.completeProfile({ fullName: v.full_name, universityId: v.university_id, school: v.school, year: v.year, phone: v.phone_number })
          setUser(u)
          onDone?.(u)
        } catch (e) {
          const err = e instanceof ApiError ? e : null
          if (err?.fieldErrors?.phone_number) setError('phone_number', { message: err.fieldErrors.phone_number })
          if (err?.fieldErrors?.university_id) setError('university_id', { message: err.fieldErrors.university_id })
          setError('root', {
            message: err?.status === 409 ? 'This university ID or phone number is already used by another account.' : (err?.message ?? 'Could not save. Please try again.'),
          })
        }
      })}
    >
      {errors.root && (
        <p role="alert" className="rounded-lg border border-blood-500/50 bg-blood-900/40 p-3 text-sm text-blood-200 sm:col-span-2">
          {errors.root.message}
        </p>
      )}

      <div className="sm:col-span-2">
        <label htmlFor="cp-email" className="label">
          Email
        </label>
        <div className="relative">
          <input id="cp-email" className="field cursor-not-allowed pr-10 opacity-75" value={user?.email ?? ''} readOnly aria-readonly="true" aria-describedby="cp-email-note" />
          <Lock className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-parchment-400" aria-hidden />
        </div>
        <p id="cp-email-note" className="mt-1.5 text-xs text-parchment-400">
          Locked to your Google account.
        </p>
      </div>

      <div className="sm:col-span-2">
        <label htmlFor="cp-name" className="label">
          Full name
        </label>
        <input id="cp-name" autoComplete="name" className="field" aria-invalid={!!errors.full_name} aria-describedby="cp-name-err" {...register('full_name')} />
        <FieldError id="cp-name-err" message={errors.full_name?.message} />
      </div>

      <div className="sm:col-span-2">
        <label htmlFor="cp-school" className="label">
          School
        </label>
        <div className="relative">
          <select id="cp-school" className="field appearance-none pr-10" aria-invalid={!!errors.school} aria-describedby="cp-school-err" {...register('school')}>
            <option value="" disabled>
              Select your school
            </option>
            {schools.map((s) => (
              <option key={s} value={s} className="bg-ink-900 text-parchment-50">
                {s}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-parchment-400" aria-hidden />
        </div>
        <FieldError id="cp-school-err" message={errors.school?.message} />
      </div>

      <div>
        <label htmlFor="cp-uid" className="label">
          University ID
        </label>
        <input id="cp-uid" autoComplete="off" placeholder="e.g. 12312345" className="field uppercase placeholder:normal-case" aria-invalid={!!errors.university_id} aria-describedby="cp-uid-err" {...register('university_id')} />
        <FieldError id="cp-uid-err" message={errors.university_id?.message} />
      </div>

      <div>
        <label htmlFor="cp-year" className="label">
          Year of study
        </label>
        <div className="relative">
          <select id="cp-year" className="field appearance-none pr-10" aria-invalid={!!errors.year} aria-describedby="cp-year-err" {...register('year')}>
            <option value="" disabled>
              Select your year
            </option>
            {YEARS.map((y) => (
              <option key={y} value={y} className="bg-ink-900 text-parchment-50">
                {yearLabel(y)}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-parchment-400" aria-hidden />
        </div>
        <FieldError id="cp-year-err" message={errors.year?.message} />
      </div>

      <div className="sm:col-span-2">
        <label htmlFor="cp-phone" className="label">
          Phone number
        </label>
        <input id="cp-phone" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="10-digit mobile" className="field" aria-invalid={!!errors.phone_number} aria-describedby="cp-phone-err" {...register('phone_number')} />
        <FieldError id="cp-phone-err" message={errors.phone_number?.message} />
      </div>

      <button type="submit" disabled={isSubmitting} className="btn-ornate is-solid w-full sm:col-span-2">
        {isSubmitting && <Spinner />} {submitLabel}
      </button>
    </form>
  )
}
