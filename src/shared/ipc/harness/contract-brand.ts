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
  /** Removes the kit file. Sessions that point at it fall back to no kit; their outputs stay. */
  'brand:delete': { input: KitRef, output: z.object({ deleted: z.boolean() }) },
} as const
