import type { BrandKit, BrandKitSummary, PaletteRole } from '@shared/brand-kit'
import { pending } from './pending'

/** View models for the read-only brand kit viewer (spec 051). Pure, so tests need no DOM. */
export type SwatchView = { hex: string; label: string }

export type KitCardView = {
  id: string
  name: string
  /** "Version 3 · updated 11 Dec 2026" */
  meta: string
  swatch: SwatchView[]
}

export type KitDetailView = KitCardView & {
  palette: (SwatchView & { role: PaletteRole })[]
  /** "Heading: Poppins 700 · Body: Inter 400, 700" */
  fonts: string
  tone: string | null
  /** "Preset voice af_heart at 1.1x" or "Library voice"; null without one. */
  voice: string | null
  hasLogo: boolean
  dos: string[]
  donts: string[]
}

/** Card for the list; labels are the hex values. `locale` is passed so tests are stable. */
export const kitCardView: (kit: BrandKitSummary, locale?: string) => KitCardView = (kit, locale) =>
  pending('kitCardView', kit, locale)

/** Detail: palette labelled "Primary · Ember" (role, then the brand's own name when set). */
export const kitDetailView: (kit: BrandKit, locale?: string) => KitDetailView = (kit, locale) =>
  pending('kitDetailView', kit, locale)

/** The message a new chat starts with when the user picks "Edit in chat" (W4 opens the session). */
export const editInChatPrompt: (kit: Pick<BrandKit, 'id' | 'name'>) => string = (kit) =>
  pending('editInChatPrompt', kit)
