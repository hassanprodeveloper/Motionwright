import { Button } from '@astryxdesign/core/Button'
import { Text } from '@astryxdesign/core/Text'
import type { MediaEntry } from '@shared/media-library'
import { mediaFacts, mediaView } from '../lib/media-view'

type Props = {
  entries: readonly MediaEntry[]
  /** Pick mode: the ids that are selected, and the toggle. Absent in manage mode. */
  selected?: ReadonlySet<string>
  onToggle?: (id: string) => void
  /** Manage mode actions. */
  onOpen?: (entry: MediaEntry) => void
  onRename?: (entry: MediaEntry) => void
  onDelete?: (entry: MediaEntry) => void
}

const tile = (isSelected: boolean) =>
  ({
    display: 'grid',
    gap: 'var(--spacing-1)',
    padding: 'var(--spacing-2)',
    borderRadius: 'var(--radius-element)',
    background: 'var(--color-background-muted)',
    outline: isSelected ? '2px solid var(--color-border-focus, currentColor)' : 'none',
    minWidth: 0,
  }) as const

const image = {
  width: '100%',
  aspectRatio: '1 / 1',
  objectFit: 'cover',
  borderRadius: 'var(--radius-element)',
  display: 'block',
  border: 0,
  padding: 0,
  background: 'transparent',
} as const

/** The Reference media library as a grid of thumbnails, used for managing and for picking. */
export function MediaGrid({ entries, selected, onToggle, onOpen, onRename, onDelete }: Props) {
  const isPicking = selected !== undefined
  return (
    <div
      role="list"
      aria-label="Reference media"
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(8.5rem, 1fr))',
        gap: 'var(--spacing-3)',
      }}
    >
      {entries.map((e) => {
        const view = mediaView(e)
        const isSelected = selected?.has(e.id) ?? false
        return (
          <div key={e.id} role="listitem" style={tile(isSelected)}>
            <button
              type="button"
              aria-pressed={isPicking ? isSelected : undefined}
              aria-label={isPicking ? `Select ${e.name}` : `Open ${e.name}`}
              style={{ ...image, cursor: isPicking ? 'pointer' : 'zoom-in' }}
              onClick={() => (isPicking ? onToggle?.(e.id) : onOpen?.(e))}
            >
              <img src={view.src} alt={e.name} style={image} />
            </button>
            <Text size="sm" maxLines={1}>
              {e.name}
            </Text>
            <Text type="supporting" size="sm" maxLines={1}>
              {mediaFacts(e)}
            </Text>
            {!isPicking && (
              <div style={{ display: 'flex', gap: 'var(--spacing-1)' }}>
                <Button label="Rename" size="sm" variant="ghost" onClick={() => onRename?.(e)} />
                <Button label="Delete" size="sm" variant="ghost" onClick={() => onDelete?.(e)} />
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
