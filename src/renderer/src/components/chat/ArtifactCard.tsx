import type { ReactNode } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { ClickableCard } from '@astryxdesign/core/ClickableCard'
import { Icon } from '@astryxdesign/core/Icon'
import { Stack, StackItem } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { OutputDetail } from '@shared/assets/gallery'
import type { ChatBlock } from '@shared/chat-blocks'
import { artifactView } from '../../lib/chat/artifact-view'

type Props = {
  block: Extract<ChatBlock, { type: 'output' }>
  detail: OutputDetail | null | undefined
  /** Opens the preview panel on this exact version. */
  onOpen?: () => void
}

const TILE = 'calc(var(--spacing-10) * 1.25)'

/** AC-3: an `output` block as a clickable artifact card: thumbnail or kind, title, version, chevron. */
export function ArtifactCard({ block, detail, onOpen }: Props): ReactNode {
  const view = artifactView(block, detail)
  return (
    <ClickableCard
      label={`Open ${view.title} ${view.versionId}`}
      onClick={onOpen}
      isDisabled={!onOpen || block.removed === true}
      variant="muted"
      padding={3}
      maxWidth="22.5rem"
    >
      <Stack direction="horizontal" gap={3} vAlign="center" width="100%">
        <div
          style={{
            width: TILE,
            height: TILE,
            flex: '0 0 auto',
            display: 'grid',
            placeItems: 'center',
            overflow: 'hidden',
            borderRadius: 'var(--radius-md)',
            background: 'var(--color-background-secondary)',
          }}
        >
          {view.thumbnailUrl ? (
            <img
              src={view.thumbnailUrl}
              alt=""
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : (
            <Text type="supporting" size="xsm">
              {view.kind}
            </Text>
          )}
        </div>
        <StackItem size="fill">
          <Stack gap={0}>
            <Text type="label" weight="semibold">
              {view.title}
            </Text>
            <Text type="supporting" color="secondary">
              {view.kind} · {view.versionId}
            </Text>
          </Stack>
        </StackItem>
        {block.removed && <Badge label="Removed" variant="neutral" />}
        {onOpen && !block.removed && <Icon icon="chevronRight" size="sm" color="secondary" />}
      </Stack>
    </ClickableCard>
  )
}
