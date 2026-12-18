import type { ReactElement } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import type { BrandKitSummary } from '@shared/brand-kit'
import { EmptyState } from '../states/EmptyState'
import { BrandKitCard } from './BrandKitCard'

export type BrandKitGridProps = {
  kits: readonly BrandKitSummary[]
  onOpen: (id: string) => void
  onEditInChat: (id: string) => void
  onDelete: (id: string) => void
  onOpenChat: (sessionId: string) => void
  /** Starts a new chat that makes a kit. */
  onMake: () => void
}

/** Kits and drafts as one card grid (draft cards carry a Draft badge); empty state offers the agent. */
export function BrandKitGrid({ kits, onMake, ...cards }: BrandKitGridProps): ReactElement {
  if (kits.length === 0)
    return (
      <EmptyState
        title="No brand kits yet"
        description="A brand kit keeps your colours, fonts and logo so every video matches."
        actions={
          <Button label="Make a brand kit with the agent" variant="primary" onClick={onMake} />
        }
      />
    )
  return (
    <Grid columns={3} gap={4}>
      {kits.map((kit) => (
        <BrandKitCard key={kit.id} kit={kit} {...cards} />
      ))}
    </Grid>
  )
}
