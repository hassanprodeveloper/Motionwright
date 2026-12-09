import { Grid } from '@astryxdesign/core/Grid'
import type { MediaEntry } from '@shared/media-library'
import { MediaCard } from './MediaCard'

type Props = {
  entries: readonly MediaEntry[]
  selected: ReadonlySet<string>
  onToggle: (id: string) => void
  /** Manage mode actions; absent in the picker, which uses a compact grid. */
  onOpen?: (entry: MediaEntry) => void
  onRename?: (entry: MediaEntry) => void
  onDelete?: (entry: MediaEntry) => void
  isCompact?: boolean
}

/** The Reference media cards in the `library` template's grid. */
export function MediaGrid({
  entries,
  selected,
  onToggle,
  onOpen,
  onRename,
  onDelete,
  isCompact,
}: Props) {
  return (
    <div role="list" aria-label="Reference media">
      <Grid columns={{ minWidth: isCompact ? 150 : 240, repeat: 'fill' }} gap={isCompact ? 3 : 4}>
        {entries.map((e) => (
          <div key={e.id} role="listitem" style={{ minWidth: 0 }}>
            <MediaCard
              entry={e}
              isSelected={selected.has(e.id)}
              isCompact={isCompact}
              onToggle={() => onToggle(e.id)}
              onOpen={onOpen && (() => onOpen(e))}
              onRename={onRename && (() => onRename(e))}
              onDelete={onDelete && (() => onDelete(e))}
            />
          </div>
        ))}
      </Grid>
    </div>
  )
}
