import { z } from 'zod'
import { BrandKit, BrandKitSummary } from '../../brand-kit'

const KitRef = z.object({ id: z.uuid() })

/**
 * IPC channels of the `brand` domain for the harness (spec 051). Read-only viewer: kits are made and
 * changed in chat (brand_* tools); the page only lists, shows and deletes them.
 */
export const brandContract = {
  /** Every kit, newest update first. */
  'brand:list': { input: z.void(), output: z.array(BrandKitSummary) },
  /** One kit; null when it does not exist (deleted or never made). */
  'brand:get': { input: KitRef, output: BrandKit.nullable() },
  /**
   * Moves the kit file to the Trash (kind `brand-kit`, restorable). Sessions that point at it fall back to no
   * kit; their outputs stay. `deleted` is false when the kit does not exist.
   */
  'brand:delete': { input: KitRef, output: z.object({ deleted: z.boolean() }) },
  /**
   * The "Use this palette" button (spec 057): sends only the palette id; main looks the palette up in the chat's
   * options and puts its colours into the chat's draft kit, which saves itself when complete. The renderer never sends hex.
   */
  'brand:usePalette': {
    input: z.object({ sessionId: z.uuid(), paletteId: z.string().min(1) }),
    output: z.object({ ok: z.boolean(), message: z.string(), saved: z.boolean() }),
  },
} as const
