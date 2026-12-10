import type { ReactElement } from 'react'
import type { BrandKitSummary } from '@shared/brand-kit'
import { pending } from './pending'

export type BrandKitCardProps = {
  kit: BrandKitSummary
  onOpen: (id: string) => void
  onEditInChat: (id: string) => void
}

/**
 * One kit in the list (`Card`): name (`Heading`), colour strip from kitCardView().swatch (chips titled
 * with the hex), meta line (`Text` supporting), buttons "Open" and "Edit in chat" (`Button`).
 */
export function BrandKitCard(props: BrandKitCardProps): ReactElement {
  return pending('BrandKitCard', props)
}
