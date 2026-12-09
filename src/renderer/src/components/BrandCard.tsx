import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { BrandKit } from '@shared/brand'
import { styleLabel } from '../lib/brand-view'
import { BrandLogo, ColorStrip } from './BrandVisuals'

type Props = {
  kit: BrandKit
  styles: readonly { id: string; name: string }[]
  onEdit: () => void
  onDuplicate: () => void
  onDelete: () => void
  /** Starts the AI assistant on this kit (spec 012). */
  onImprove: () => void
}

/** One kit in the list: name, colour strip, logo thumbnail and style. */
export function BrandCard({ kit, styles, onEdit, onDuplicate, onDelete, onImprove }: Props) {
  return (
    <Card>
      <Stack gap={3}>
        <Stack direction="horizontal" gap={3}>
          <Heading level={3}>{kit.name}</Heading>
          <BrandLogo id={kit.id} version={kit.updatedAt} label={`${kit.name} logo`} size={4} />
        </Stack>
        <ColorStrip colors={kit.colors} />
        <Text type="supporting">{styleLabel(kit.style, styles)}</Text>
        <Stack direction="horizontal" gap={2}>
          <Button label="Edit" variant="primary" size="sm" onClick={onEdit} />
          <Button label="Improve with AI" variant="ghost" size="sm" onClick={onImprove} />
          <Button label="Duplicate" variant="ghost" size="sm" onClick={onDuplicate} />
          <Button label="Delete" variant="ghost" size="sm" onClick={onDelete} />
        </Stack>
      </Stack>
    </Card>
  )
}
