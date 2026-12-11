import { z } from 'zod'
import { BrandKit, BrandKitSummary } from '../../brand-kit'
import { FontCheck } from '../../fonts'

const KitFontRole = z.enum(['heading', 'body'])

/** What a saved kit's font change did: the usable check, one line for the user, and the updated kit when it changed. */
export const KitFontSet = z.object({
  ok: z.boolean(),
  message: z.string(),
  check: FontCheck.optional(),
  kit: BrandKit.optional(),
})
export type KitFontSet = z.infer<typeof KitFontSet>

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
  /**
   * Sets the heading or body font of a saved kit (spec 057 AC-8). Main runs the same usable gate as `fonts:use`
   * (a catalogue font is downloaded first; a refusal changes nothing) and saves the kit through the store.
   */
  'brand:setKitFont': {
    input: z.object({ kitId: z.uuid(), role: KitFontRole, family: z.string().trim().min(1).max(60) }),
    output: KitFontSet,
  },
  /** Opens the file dialog, stores the file as a font element and sets its family on the saved kit; null when cancelled. */
  'brand:addKitFontFile': {
    input: z.object({ kitId: z.uuid(), role: KitFontRole }),
    output: KitFontSet.nullable(),
  },
} as const
