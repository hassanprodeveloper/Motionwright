import type { BrandKit, BrandKitSummary } from '@shared/brand-kit'
import type { ElementView } from '@shared/assets/library'

/** First message of the chat the empty state starts. */
export const MAKE_KIT_PROMPT =
  'I want to make a brand kit. Ask me about the brand (name, colours, fonts, logo, tone), then create it.'

/** Drafts first (work in progress), then saved kits, each newest first. */
export function orderKits(kits: readonly BrandKitSummary[]): BrandKitSummary[] {
  const rank = (k: BrandKitSummary): number => (k.status === 'draft' ? 0 : 1)
  return [...kits].sort((a, b) => rank(a) - rank(b) || b.updatedAt.localeCompare(a.updatedAt))
}

/** The kit's logo as an `app-media://` URL from the element library, or null. */
export function logoUrlOf(kit: BrandKit, elements: readonly ElementView[]): string | null {
  const ref = kit.logo
  if (!ref) return null
  return elements.find((e) => e.id === ref.id)?.url ?? null
}
