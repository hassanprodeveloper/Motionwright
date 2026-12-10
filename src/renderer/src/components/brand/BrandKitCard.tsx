import type { ReactElement } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { BrandKitSummary } from '@shared/brand-kit'
import { kitCardView } from './brand-kit-view'
import { SwatchChip } from './SwatchChip'

export type BrandKitCardProps = {
  kit: BrandKitSummary
  onOpen: (id: string) => void
  onEditInChat: (id: string) => void
}

/**
 * One kit in the list (`Card`): name (`Heading`), colour strip from kitCardView().swatch (chips titled
 * with the hex), meta line (`Text` supporting), buttons "Open" and "Edit in chat" (`Button`).
 */
export function BrandKitCard({ kit, onOpen, onEditInChat }: BrandKitCardProps): ReactElement {
  const v = kitCardView(kit)
  return (
    <Card>
      <Stack gap={2}>
        <Heading level={3}>{v.name}</Heading>
        <Stack direction="horizontal" gap={1}>
          {v.swatch.map((s) => (
            <SwatchChip key={s.hex} hex={s.hex} label={s.label} />
          ))}
        </Stack>
        <Text type="supporting">{v.meta}</Text>
        <Stack direction="horizontal" gap={2}>
          <Button label="Open" onClick={() => onOpen(v.id)} />
          <Button label="Edit in chat" variant="ghost" onClick={() => onEditInChat(v.id)} />
        </Stack>
      </Stack>
    </Card>
  )
}
