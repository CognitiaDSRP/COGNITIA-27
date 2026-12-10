const tz = 'Asia/Kolkata'

export const fmtDate = (iso: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  new Intl.DateTimeFormat('en-IN', { timeZone: tz, ...opts }).format(new Date(iso))

const ordinalRules = new Intl.PluralRules('en', { type: 'ordinal' })
const ordinalSuffixes = { one: 'st', two: 'nd', few: 'rd', other: 'th', zero: 'th', many: 'th' }

export const fmtOrdinalDay = (iso: string) => {
  const day = fmtDate(iso, { day: 'numeric' })
  return `${day}${ordinalSuffixes[ordinalRules.select(Number(day))]}`
}

export const fmtTime = (iso: string) =>
  new Intl.DateTimeFormat('en-IN', { timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(iso))

export const fmtDay = (iso: string) => fmtDate(iso, { weekday: 'short', day: 'numeric', month: 'short' })

export const fmtDateTime = (iso: string) => `${fmtDay(iso)} · ${fmtTime(iso)}`

/** ₹ amount from a number or the backend's decimal string. */
export const rupees = (v: number | string) => {
  const n = Number(v) || 0
  return n === 0 ? 'Free' : `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
}

export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

export function countdown(target: string, now = Date.now()) {
  const ms = Math.max(0, new Date(target).getTime() - now)
  return {
    days: Math.floor(ms / 86_400_000),
    hours: Math.floor((ms / 3_600_000) % 24),
    minutes: Math.floor((ms / 60_000) % 60),
    seconds: Math.floor((ms / 1000) % 60),
    done: ms === 0,
  }
}
