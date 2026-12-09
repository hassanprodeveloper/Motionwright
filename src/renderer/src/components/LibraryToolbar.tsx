import type { ReactNode } from 'react'
import { DropdownMenu } from '@astryxdesign/core/DropdownMenu'
import { Stack } from '@astryxdesign/core/Stack'
import { TextInput } from '@astryxdesign/core/TextInput'
import { ToggleButton, ToggleButtonGroup } from '@astryxdesign/core/ToggleButton'
import { BROWSE_SORT_LABELS } from '../lib/library-browse'
import type { BrowseSort } from '../lib/library-browse'

type Props = {
  query: string
  onQuery: (q: string) => void
  placeholder: string
  sort: BrowseSort
  onSort: (s: BrowseSort) => void
  /** Filter toggles (the first is the "All" option); hidden when there is nothing to filter. */
  filter?: { label: string; options: { value: string; label: string }[]; value: string }
  onFilter?: (value: string) => void
  /** Trailing actions, such as the add button. */
  actions?: ReactNode
}

/** The `library` template's toolbar: search box, filter toggles and sort menu (ADR 0018). */
export function LibraryToolbar({
  query,
  onQuery,
  placeholder,
  sort,
  onSort,
  filter,
  onFilter,
  actions,
}: Props) {
  return (
    <Stack gap={3}>
      <TextInput
        label="Search"
        isLabelHidden
        placeholder={placeholder}
        value={query}
        onChange={onQuery}
        startIcon="search"
        hasClear
      />
      <Stack direction="horizontal" gap={3} vAlign="center" hAlign="between" wrap="wrap">
        {filter && filter.options.length > 1 ? (
          <ToggleButtonGroup
            label={filter.label}
            value={filter.value}
            onChange={(v) => onFilter?.(typeof v === 'string' ? v : (filter.options[0]?.value ?? ''))}
          >
            {filter.options.map((o) => (
              <ToggleButton key={o.value} label={o.label} value={o.value} />
            ))}
          </ToggleButtonGroup>
        ) : (
          <span />
        )}
        <Stack direction="horizontal" gap={2} vAlign="center" wrap="wrap">
          <DropdownMenu
            button={{ label: `Sort: ${BROWSE_SORT_LABELS[sort]}` }}
            items={(Object.keys(BROWSE_SORT_LABELS) as BrowseSort[]).map((s) => ({
              label: BROWSE_SORT_LABELS[s],
              onClick: () => onSort(s),
            }))}
          />
          {actions}
        </Stack>
      </Stack>
    </Stack>
  )
}
