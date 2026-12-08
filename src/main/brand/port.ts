import type { BrandKit, BrandKitInput } from '@shared/brand'

/** What the chat needs from brand kits: the known kits, a generation's own copy, and kits made from the basics form. */
export type BrandWiring = {
  kits: () => Promise<BrandKit[]>
  /** Gives the generation its own copy of the kit, or removes it for null (spec 010). */
  attach: (generationId: string, kitId: string | null) => Promise<void>
  /** Gives the generation a copy of a kit that is not saved in the user's list (the basics form). */
  attachDraft: (generationId: string, kit: BrandKit) => Promise<void>
  createKit: (input: BrandKitInput) => Promise<BrandKit>
}
