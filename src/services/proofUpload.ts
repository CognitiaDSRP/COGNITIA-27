/**
 * Payment screenshot upload.
 *
 * The backend stores only a URL (`payment_image_url`); after the payment is submitted it downloads
 * the image from that URL and files it in Google Drive (one folder per university ID) and the
 * payments sheet (app/services/google_payment_mirror.py). So the image has to be reachable by
 * the backend at a URL first:
 *  - with VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY and VITE_PROOF_BUCKET set, it goes to that
 *    public Supabase Storage bucket (for the hosted site);
 *  - otherwise, in development, the Vite dev server keeps it under .proof-uploads/ and serves it
 *    (see proofUploads() in vite.config.ts); the backend on the same machine fetches it from there.
 */
export const PROOF_MAX_BYTES = 15 * 1024 * 1024 // the backend's limit for the Drive copy
export const PROOF_TYPES = ['image/png', 'image/jpeg', 'image/webp']

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/$/, '')
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
const BUCKET = import.meta.env.VITE_PROOF_BUCKET as string | undefined

/** Problems with the chosen file, in words a participant understands, or null if it is fine. */
export function checkProofFile(f: File): string | null {
  if (!PROOF_TYPES.includes(f.type)) return 'Choose a PNG, JPG or WebP image of the payment screen.'
  if (f.size > PROOF_MAX_BYTES) return `That image is ${(f.size / 1048576).toFixed(1)} MB; the limit is 15 MB.`
  if (f.size < 2048) return 'That file looks empty. Take the screenshot again.'
  return null
}

/** Large photos are scaled down (longest side 2000 px) so the upload is quick on mobile data. */
async function shrink(f: File): Promise<Blob> {
  if (f.size < 1.5 * 1048576) return f
  try {
    const bmp = await createImageBitmap(f)
    const k = Math.min(1, 2000 / Math.max(bmp.width, bmp.height))
    const c = document.createElement('canvas')
    c.width = Math.round(bmp.width * k)
    c.height = Math.round(bmp.height * k)
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
    const out = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.88))
    return out && out.size < f.size ? out : f
  } catch {
    return f
  }
}

const extFor = (t: string) => (t === 'image/png' ? 'png' : t === 'image/webp' ? 'webp' : 'jpg')

/** Uploads the screenshot and returns the URL to send as payment_image_url. */
export async function uploadProof(f: File, orderId: string): Promise<string> {
  const blob = await shrink(f)
  const type = blob.type || f.type
  const name = `${orderId.replace(/[^A-Za-z0-9-]/g, '')}-${Date.now()}.${extFor(type)}`
  if (SUPABASE_URL && SUPABASE_KEY && BUCKET) {
    const r = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${name}`, {
      method: 'POST',
      // Supabase Storage rejects a request without Authorization (400), even with the apikey header
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, 'Content-Type': type, 'x-upsert': 'false' },
      body: blob,
    })
    if (!r.ok) throw new Error('The screenshot could not be uploaded. Check your connection and try again.')
    return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${name}`
  }
  if (import.meta.env.DEV) {
    const r = await fetch(`/__proof-upload?name=${encodeURIComponent(name)}`, { method: 'POST', headers: { 'Content-Type': type }, body: blob })
    if (!r.ok) throw new Error('The screenshot could not be uploaded. Please try again.')
    return ((await r.json()) as { url: string }).url
  }
  throw new Error('Screenshot upload is not set up on this site yet. Contact the Cognitia team.')
}
