import { Card } from '@astryxdesign/core/Card'
import { Divider } from '@astryxdesign/core/Divider'
import { DropdownMenu } from '@astryxdesign/core/DropdownMenu'
import { Heading } from '@astryxdesign/core/Heading'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { BrandKit } from '@shared/brand'
import { styleLabel, updatedLabel } from '../lib/brand-view'
import { BrandLogo } from './BrandVisuals'
import { ColorDots } from './ColorDots'

type Props = {
  kit: BrandKit
  styles: readonly { id: string; name: string }[]
  onEdit: () => void
  onDuplicate: () => void
  onDelete: () => void
  /** Starts the AI assistant on this kit (spec 012). */
  onImprove: () => void
}

const tile = {
  width: 'calc(var(--spacing-6) * 2)',
  height: 'calc(var(--spacing-6) * 2)',
  flex: 'none',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  overflow: 'hidden',
  borderRadius: 'var(--radius-element)',
  background: 'var(--color-surface-muted, rgb(255 255 255 / 0.06))',
} as const

/** One kit in the list: logo tile, name, style and tone, colour dots and the update date. */
export function BrandCard({ kit, styles, onEdit, onDuplicate, onDelete, onImprove }: Props) {
  const style = styleLabel(kit.style, styles)
  return (
    <Card minHeight={220}>
      <Stack gap={3}>
        <Stack direction="horizontal" gap={3} vAlign="start">
          <div style={tile}>
            <BrandLogo id={kit.id} version={kit.updatedAt} label={`${kit.name} logo`} size={4} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <Stack gap={1}>
              <Heading level={3} maxLines={2}>
                {kit.name}
              </Heading>
              <Text type="supporting" maxLines={1}>
                {style}
              </Text>
            </Stack>
          </div>
          <DropdownMenu
            placement="below"
            alignment="end"
            hasChevron={false}
            renderTrigger={(p) => (
              <IconButton
                {...p}
                label={`Actions for ${kit.name}`}
                variant="ghost"
                size="sm"
                icon={<Icon icon="moreHorizontal" />}
              />
            )}
            items={[
              { label: 'Edit', onClick: onEdit },
              { label: 'Improve with AI', onClick: onImprove },
              { label: 'Duplicate', onClick: onDuplicate },
              { label: 'Delete', onClick: onDelete },
            ]}
          />
        </Stack>
        {kit.tone && (
          <Text type="supporting" maxLines={3}>
            {kit.tone}
          </Text>
        )}
        <Divider />
        <ColorDots colors={kit.colors} />
        <Text type="supporting">{updatedLabel(kit.updatedAt)}</Text>
      </Stack>
    </Card>
  )
}
