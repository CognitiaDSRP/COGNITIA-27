import { useEffect, useRef, useState } from 'react'
import { Check, Copy, ImageUp, RefreshCw, Smartphone, X } from 'lucide-react'
import { PAYMENT } from '../../config/fest'
import { ApiError, type CCheckout } from '../../services/catalyst'
import { checkProofFile, PROOF_TYPES, uploadProof } from '../../services/proofUpload'
import { cn, rupees } from '../../utils/format'
import { FieldError, Spinner } from './UI'

const cleanUtr = (v: string) => v.replace(/\s/g, '')
function utrProblem(v: string): string | null {
  if (!v) return 'Enter the 12-digit UTR from your UPI app.'
  if (!/^\d+$/.test(v)) return 'A UPI UTR has digits only.'
  if (v.length !== 12) return `A UPI UTR is 12 digits; you entered ${v.length}.`
  return null
}

/**
 * Pay the order by UPI, then attach the payment screenshot (the image itself) and the UTR.
 * The screenshot is uploaded first; its URL goes to POST /transactions/submit, and the backend
 * copies the image into Google Drive.
 */
export function PayStep({ order, onSubmit }: { order: CCheckout; onSubmit: (utr: string, imageUrl: string) => Promise<void> }) {
  const [copied, setCopied] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [fileErr, setFileErr] = useState<string | null>(null)
  const [utr, setUtr] = useState('')
  const [utrErr, setUtrErr] = useState<string | null>(null)
  const [rootErr, setRootErr] = useState<string | null>(null)
  const [phase, setPhase] = useState<'idle' | 'uploading' | 'submitting'>('idle')
  const [drag, setDrag] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  /** the upload starts as soon as a screenshot is chosen, so "Submit" only has to wait for what is left;
   *  the same upload is reused when a submit is retried */
  const upload = useRef<{ file: File; url: Promise<string> } | null>(null)
  const [upState, setUpState] = useState<'idle' | 'uploading' | 'done' | 'failed'>('idle')
  /** why the last upload failed, shown under the file so the cause is visible */
  const [upErr, setUpErr] = useState<string | null>(null)
  const amount = Number(order.amount)
  const upi = `upi://pay?pa=${encodeURIComponent(PAYMENT.upiId)}&pn=${encodeURIComponent(PAYMENT.payee)}&am=${amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(order.order_id.slice(0, 30))}`

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview])

  const pick = (f: File | undefined) => {
    if (!f) return
    const problem = checkProofFile(f)
    setFileErr(problem)
    if (problem) return
    setFile(f)
    setPreview(URL.createObjectURL(f))
    startUpload(f)
  }

  const startUpload = (f: File) => {
    const url = uploadProof(f, order.order_id)
    upload.current = { file: f, url }
    setUpState('uploading')
    setUpErr(null)
    url.then(
      () => upload.current?.file === f && setUpState('done'),
      (err: unknown) => {
        console.error('Payment screenshot upload failed', err)
        if (upload.current?.file !== f) return
        setUpState('failed')
        setUpErr(err instanceof Error ? err.message : String(err))
      },
    )
  }

  // a screenshot copied to the clipboard can be pasted straight in (Ctrl+V)
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const f = Array.from(e.clipboardData?.files ?? []).find((x) => x.type.startsWith('image/'))
      if (!f) return
      e.preventDefault()
      pick(new File([f], f.name && f.name !== 'image.png' ? f.name : `pasted-screenshot.${f.type.split('/')[1] ?? 'png'}`, { type: f.type }))
    }
    document.addEventListener('paste', onPaste)
    return () => document.removeEventListener('paste', onPaste)
  })

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setRootErr(null)
    const u = cleanUtr(utr)
    const ue = utrProblem(u)
    setUtrErr(ue)
    if (!file) setFileErr('Attach the screenshot of your payment.')
    if (ue || !file) return
    try {
      setPhase('uploading')
      if (upload.current?.file !== file || upState === 'failed') startUpload(file)
      const url = await upload.current!.url
      setPhase('submitting')
      await onSubmit(u, url)
    } catch (err) {
      const api = err instanceof ApiError ? err : null
      const fe = api?.fieldErrors ?? {}
      if (fe.utr) setUtrErr(fe.utr)
      else if (fe.payment_image_url) setFileErr('The screenshot was not accepted. Attach the image again.')
      else if (api?.status === 409 && /UTR/i.test(api.message)) setUtrErr('This UTR has already been used for a payment.')
      else if (api && api.status >= 500) setRootErr('Your proof could not be saved because of a problem on our side. Your UPI payment is not affected: try again in a minute, or contact the team with your UTR.')
      else setRootErr(err instanceof Error ? err.message : 'Could not submit the payment. Please try again.')
    } finally {
      setPhase('idle')
    }
  }

  return (
    <div>
      <div className="rounded-xl border border-blood-700/45 bg-ink-950/60 p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="chapter-label">Amount to pay</p>
            <p className="mt-1 font-display text-3xl text-parchment-50">{rupees(amount)}</p>
          </div>
          <div className="text-right text-xs text-parchment-400">
            Order
            <br />
            <span className="font-mono text-parchment-200">{order.order_id}</span>
          </div>
        </div>
        <p className="mt-4 text-sm text-parchment-300">Pay this exact amount to the UPI ID from any UPI app (GPay, PhonePe, Paytm, BHIM):</p>
        <div className="mt-2 flex items-center gap-2">
          <code className="flex-1 truncate rounded-md border border-blood-700/55 bg-ink-900 px-3 py-2 font-mono text-parchment-50">{PAYMENT.upiId}</code>
          <button
            type="button"
            className="btn btn-ghost px-3"
            onClick={() => {
              navigator.clipboard?.writeText(PAYMENT.upiId)
              setCopied(true)
              setTimeout(() => setCopied(false), 1800)
            }}
            aria-label="Copy UPI ID"
          >
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
          </button>
        </div>
        <a href={upi} className="btn btn-primary mt-3 w-full sm:hidden">
          <Smartphone className="size-4" aria-hidden /> Pay in UPI app
        </a>
      </div>

      <form noValidate className="mt-6 space-y-5" onSubmit={submit}>
        {rootErr && (
          <p role="alert" className="rounded-lg border border-blood-500/50 bg-blood-900/40 p-3 text-sm text-blood-200">
            {rootErr}
          </p>
        )}

        <div>
          <p id="proof-label" className="label">
            Payment screenshot
          </p>
          <input
            ref={input}
            id="proof-file"
            type="file"
            accept={PROOF_TYPES.join(',')}
            className="sr-only"
            aria-labelledby="proof-label"
            aria-describedby="proof-err proof-help"
            onChange={(e) => pick(e.target.files?.[0] ?? undefined)}
          />
          {preview && file ? (
            <div className="flex items-center gap-4 rounded-xl border border-emerald-400/40 bg-emerald-400/[.05] p-3">
              <img src={preview} alt="Your payment screenshot" className="h-24 w-16 shrink-0 rounded-md border border-white/10 object-cover" />
              <div className="min-w-0 flex-1 text-sm">
                <p className="truncate text-parchment-50">{file.name}</p>
                <p className={cn('flex items-center gap-1.5', upState === 'failed' ? 'text-blood-300' : upState === 'done' ? 'text-emerald-300' : 'text-parchment-400')}>
                  {upState === 'uploading' && <Spinner />}
                  {upState === 'done' && <Check className="size-3.5" aria-hidden />}
                  {(file.size / 1024).toFixed(0)} KB ·{' '}
                  {upState === 'uploading' ? 'uploading…' : upState === 'done' ? 'uploaded' : upState === 'failed' ? 'upload failed, it will retry when you submit' : 'ready'}
                </p>
                {upState === 'failed' && upErr && <p className="mt-0.5 text-xs text-blood-300/90">{upErr}</p>}
              </div>
              <button type="button" className="btn btn-ghost px-3" onClick={() => input.current?.click()} aria-label="Choose a different screenshot">
                <RefreshCw className="size-4" aria-hidden />
              </button>
              <button
                type="button"
                className="btn btn-ghost px-3"
                onClick={() => {
                  setFile(null)
                  setPreview(null)
                  upload.current = null
                  setUpState('idle')
                  if (input.current) input.current.value = ''
                }}
                aria-label="Remove screenshot"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => input.current?.click()}
              onDragOver={(e) => {
                e.preventDefault()
                setDrag(true)
              }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => {
                e.preventDefault()
                setDrag(false)
                pick(e.dataTransfer.files?.[0])
              }}
              className={cn(
                'flex w-full flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-7 text-center transition',
                fileErr ? 'border-blood-400/70' : drag ? 'border-blood-400 bg-blood-900/50' : 'border-blood-500/40 hover:border-blood-500/70 hover:bg-blood-900/50',
              )}
            >
              <ImageUp className="size-7 text-blood-300" aria-hidden />
              <span className="text-parchment-50">Upload the screenshot of your payment</span>
              <span className="text-xs text-parchment-400">Tap to choose, drop it here or paste it · PNG, JPG or WebP, up to 15 MB</span>
            </button>
          )}
          <p id="proof-help" className="mt-1.5 text-xs text-parchment-400">
            The screen your UPI app shows after paying, with the amount and UTR visible. It is filed with your payment in the Cognitia Drive.
          </p>
          <FieldError id="proof-err" message={fileErr ?? undefined} />
        </div>

        <div>
          <label htmlFor="utr" className="label">
            UTR / UPI reference number
          </label>
          <input
            id="utr"
            className="field font-mono tracking-wider"
            inputMode="numeric"
            maxLength={16}
            placeholder="e.g. 412345678901"
            autoComplete="off"
            value={utr}
            onChange={(e) => {
              setUtr(e.target.value)
              if (utrErr) setUtrErr(null)
            }}
            aria-invalid={!!utrErr}
            aria-describedby="utr-err utr-help"
          />
          <p id="utr-help" className="mt-1.5 text-xs text-parchment-400">
            12 digits, on the payment receipt in your UPI app.
          </p>
          <FieldError id="utr-err" message={utrErr ?? undefined} />
        </div>

        <button type="submit" disabled={phase !== 'idle'} className="btn-ornate is-solid w-full">
          {phase !== 'idle' && <Spinner />} {phase === 'uploading' ? 'Uploading screenshot…' : phase === 'submitting' ? 'Submitting…' : 'I have paid · Submit proof'}
        </button>
      </form>
    </div>
  )
}
