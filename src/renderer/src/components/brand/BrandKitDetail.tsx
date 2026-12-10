import type { ReactElement } from 'react'
import type { BrandKit } from '@shared/brand-kit'
import { pending } from './pending'

export type BrandKitDetailProps = {
  kit: BrandKit
  /** Logo URL from the element library (`app-media://`), or null. */
  logoUrl: string | null
  onEditInChat: (id: string) => void
  onDelete: (id: string) => void
}

/**
 * Read-only kit page from kitDetailView(): palette rows (chip + label + hex), fonts, tone, voice, logo
 * (`img` only), Do / Don't lists. No inputs: changes happen in chat ("Edit in chat", primary `Button`);
 * "Delete" opens a confirm dialog owned by the page (brand:delete).
 */
export function BrandKitDetail(props: BrandKitDetailProps): ReactElement {
  return pending('BrandKitDetail', props)
}
