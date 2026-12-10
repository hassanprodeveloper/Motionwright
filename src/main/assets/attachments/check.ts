import { ATTACH_LIMITS, ATTACH_TYPES_LABEL } from '@shared/attachments'
import type { ImageTools } from './store'
import { sniffImage } from '../sniff'
import type { Sniffed } from '../sniff'

export const mb = (n: number): string => `${String(Math.round((n / 1024 / 1024) * 10) / 10)} MB`

export type Checked = { ok: true; seen: Sniffed } | { ok: false; reason: string }

/**
 * Whether these bytes may be kept as an image (spec 026): a real png, jpeg, webp or gif, within the size
 * limits, and one the model can take (as is, or scaled down by `images`). A refusal carries a plain reason.
 */
export function checkImage(name: string, data: Buffer, images: ImageTools): Checked {
  if (data.length > ATTACH_LIMITS.maxBytes)
    return { ok: false, reason: `${name} is larger than ${mb(ATTACH_LIMITS.maxBytes)}.` }
  const seen = sniffImage(data)
  if (!seen)
    return {
      ok: false,
      reason: /^%PDF/.test(data.toString('latin1', 0, 5))
        ? `${name} is a PDF. PDFs cannot be attached yet; use ${ATTACH_TYPES_LABEL}.`
        : `${name} is not a supported image. Use ${ATTACH_TYPES_LABEL}.`,
    }
  const tooBig = data.length > ATTACH_LIMITS.modelBytes
  const tooWide = Math.max(seen.width, seen.height) > ATTACH_LIMITS.maxSide
  if (
    (tooBig || tooWide) &&
    !images.fit(data, seen.mime, {
      maxBytes: ATTACH_LIMITS.modelBytes,
      maxSide: ATTACH_LIMITS.modelEdge,
    })
  )
    return {
      ok: false,
      reason: `${name} is too large for Claude (${mb(data.length)}, ${String(seen.width)}x${String(seen.height)}) and cannot be scaled down here. Use a png or jpeg under ${mb(ATTACH_LIMITS.modelBytes)}.`,
    }
  return { ok: true, seen }
}

/** A plain file name: no folders, no control characters, at most 120 characters. */
export function cleanName(name: string, fallback = 'Pasted image.png'): string {
  const base = name.replace(/\\/g, '/').split('/').pop() ?? ''
  return (
    [...base]
      .filter((c) => c.charCodeAt(0) > 31)
      .join('')
      .trim()
      .slice(0, 120) || fallback
  )
}
