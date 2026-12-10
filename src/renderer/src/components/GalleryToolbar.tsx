import { DropdownMenu } from '@astryxdesign/core/DropdownMenu'
import { Selector } from '@astryxdesign/core/Selector'
import { Stack } from '@astryxdesign/core/Stack'
import { TextInput } from '@astryxdesign/core/TextInput'
import { ToggleButton } from '@astryxdesign/core/ToggleButton'
import type { Kind } from '@shared/generation'
import { SORT_LABELS } from '../lib/gallery-view'
import type { GallerySort } from '../lib/gallery-view'
import { kindLabel } from '../lib/start-view'

type Props = {
  query: string
  onQuery: (q: string) => void
  kinds: Kind[]
  kind: Kind | 'all'
  onKind: (k: Kind | 'all') => void
  /** Collections that have items; the selector is hidden when empty. */
  collections: { id: string; name: string }[]
  collection: string
  onCollection: (id: string) => void
  sort: GallerySort
  onSort: (s: GallerySort) => void
}

/** Search box, sort menu and the kind and collection filters above the Gallery grid. */
export function GalleryToolbar(p: Props) {
  return (
    <Stack gap={3}>
      <Stack direction="horizontal" gap={3} vAlign="end" wrap="wrap">
        <div style={{ flex: '1 1 16rem' }}>
          <TextInput
            label="Search"
            isLabelHidden
            placeholder="Search by title, collection or destination"
            value={p.query}
            onChange={p.onQuery}
            startIcon="search"
            hasClear
          />
        </div>
        <DropdownMenu
          button={{ label: `Sort: ${SORT_LABELS[p.sort]}` }}
          items={(Object.keys(SORT_LABELS) as GallerySort[]).map((s) => ({
            label: SORT_LABELS[s],
            onClick: () => p.onSort(s),
          }))}
        />
      </Stack>
      <Stack direction="horizontal" gap={3} vAlign="center" wrap="wrap">
        {p.kinds.length > 0 && (
          <Stack direction="horizontal" gap={2}>
            <ToggleButton
              label="All"
              isPressed={p.kind === 'all'}
              onPressedChange={() => p.onKind('all')}
            />
            {p.kinds.map((k) => (
              <ToggleButton
                key={k}
                label={kindLabel(k)}
                isPressed={p.kind === k}
                onPressedChange={() => p.onKind(k)}
              />
            ))}
          </Stack>
        )}
        {p.collections.length > 0 && (
          <Stack direction="horizontal" gap={2} vAlign="center">
            <span>Collection</span>
            <Selector
              label="Collection"
              isLabelHidden
              options={[
                { value: 'all', label: 'All items' },
                { value: 'none', label: 'One-offs (no collection)' },
                ...p.collections.map((o) => ({ value: o.id, label: o.name })),
              ]}
              value={p.collection}
              onChange={(v) => p.onCollection(v ?? 'all')}
            />
          </Stack>
        )}
      </Stack>
    </Stack>
  )
}
