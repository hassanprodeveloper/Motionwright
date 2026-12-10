import { z } from 'zod'
import { BrandSessionListItem, DraftView, SessionEdit, SessionRef } from '../brand-session'
import { BrandKit } from '../brand'

/** Brand kit session channels (spec 012), spread into the main contract. */
export const brandSessionContract = {
  /** AI-assisted brand kit sessions (spec 012). Chat uses `chat:*` with the session id. */
  'brandsession:create': {
    input: z.object({ kitId: z.uuid().nullable().optional() }),
    output: z.object({ id: z.uuid() }),
  },
  'brandsession:list': { input: z.void(), output: z.array(BrandSessionListItem) },
  'brandsession:draft': { input: SessionRef, output: DraftView },
  /** Opens the file dialog in main; null when cancelled. The renderer then sends the raster. */
  'brandsession:uploadLogo': {
    input: SessionRef,
    output: z
      .object({ candidateId: z.string(), previewUrl: z.string(), dataUrl: z.string() })
      .nullable(),
  },
  'brandsession:submitRaster': {
    input: SessionRef.extend({ candidateId: z.string(), png: z.instanceof(Uint8Array) }),
    output: DraftView,
  },
  'brandsession:pickCandidate': {
    input: SessionRef.extend({ candidateId: z.string().nullable() }),
    output: DraftView,
  },
  /** A font file dropped, pasted or picked in the chat composer; checked by its bytes in main (spec 048). */
  'brandsession:addFont': {
    input: SessionRef.extend({ name: z.string().min(1).max(200), data: z.instanceof(Uint8Array) }),
    output: DraftView,
  },
  /** A hand edit in the panel (name, tone, colours, fonts); source becomes `user`. */
  'brandsession:edit': { input: SessionRef.extend({ patch: SessionEdit }), output: DraftView },
  'brandsession:save': { input: SessionRef, output: BrandKit },
  'brandsession:discard': { input: SessionRef, output: z.void() },
} as const
