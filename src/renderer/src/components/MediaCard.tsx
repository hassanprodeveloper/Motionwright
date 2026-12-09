import { Card } from '@astryxdesign/core/Card'
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput'
import { Heading } from '@astryxdesign/core/Heading'
import { MoreMenu } from '@astryxdesign/core/MoreMenu'
import { Section } from '@astryxdesign/core/Section'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { MediaEntry } from '@shared/media-library'
import { mediaFacts, mediaView } from '../lib/media-view'

type Props = {
  entry: MediaEntry
  isSelected: boolean
  onToggle: () => void
  /** Manage mode: the thumbnail opens the lightbox. Absent in the picker, where it selects. */
  onOpen?: () => void
  /** Manage actions in a menu; absent in the picker. */
  onRename?: () => void
  onDelete?: () => void
  isCompact?: boolean
}

const frame = {
  width: '100%',
  aspectRatio: '16 / 9',
  position: 'relative',
  overflow: 'hidden',
  background: 'var(--color-background-muted)',
  display: 'block',
  border: 0,
  padding: 0,
} as const

const fill = { position: 'absolute', inset: 0, width: '100%', height: '100%' } as const

const checkbox = {
  position: 'absolute',
  top: 'var(--spacing-2)',
  left: 'var(--spacing-2)',
  background: 'var(--color-background-default)',
  borderRadius: 'var(--radius-element)',
  padding: 'var(--spacing-1)',
} as const

/** One Reference media image as the `library` template's card: 16/9 thumbnail, name and facts (ADR 0018). */
export function MediaCard({
  entry,
  isSelected,
  onToggle,
  onOpen,
  onRename,
  onDelete,
  isCompact,
}: Props) {
  const view = mediaView(entry)
  return (
    <Card padding={0} variant={isSelected ? 'orange' : 'default'}>
      <div style={{ position: 'relative' }}>
        <button
          type="button"
          aria-label={onOpen ? `Open ${entry.name}` : `Select ${entry.name}`}
          style={{ ...frame, cursor: onOpen ? 'zoom-in' : 'pointer' }}
          onClick={onOpen ?? onToggle}
        >
          <img
            src={view.src}
            alt={entry.name}
            loading="lazy"
            style={{ ...fill, objectFit: 'cover' }}
          />
        </button>
        <div style={checkbox}>
          <CheckboxInput
            label={`Select ${entry.name}`}
            isLabelHidden
            value={isSelected}
            onChange={onToggle}
          />
        </div>
      </div>
      <Section variant="transparent" padding={isCompact ? 3 : 4}>
        <Stack direction="horizontal" gap={2} vAlign="start" hAlign="between">
          <Stack gap={1}>
            <Heading level={3} maxLines={1}>
              {entry.name}
            </Heading>
            <Text type="supporting" size="sm" maxLines={1}>
              {mediaFacts(entry)}
            </Text>
          </Stack>
          {onRename && onDelete && (
            <MoreMenu
              label={`More options for ${entry.name}`}
              size="sm"
              items={[
                { label: 'Rename', onClick: onRename },
                { label: 'Delete', onClick: onDelete },
              ]}
            />
          )}
        </Stack>
      </Section>
    </Card>
  )
}
