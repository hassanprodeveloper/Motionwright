import { Selector } from '@astryxdesign/core/Selector'
import { Stack } from '@astryxdesign/core/Stack'
import { TextInput } from '@astryxdesign/core/TextInput'
import { ToggleButton, ToggleButtonGroup } from '@astryxdesign/core/ToggleButton'
import { VOICE_USE_CASES } from '@shared/voice-samples'
import type { VoicesFilter } from '../lib/voices-view'

type Props = { filter: VoicesFilter; onChange: (next: VoicesFilter) => void }

const GENDERS = [
  { value: 'all', label: 'All' },
  { value: 'F', label: 'Female' },
  { value: 'M', label: 'Male' },
]

/** Search box plus gender and use-case filters for the voice cards. */
export function VoicesToolbar({ filter, onChange }: Props) {
  return (
    <Stack gap={3}>
      <TextInput
        label="Search"
        isLabelHidden
        placeholder="Search voices by name, style or use case"
        value={filter.query}
        onChange={(query) => onChange({ ...filter, query })}
        startIcon="search"
        hasClear
      />
      <Stack direction="horizontal" gap={3} vAlign="center" wrap="wrap" hAlign="start">
        <ToggleButtonGroup
          label="Filter by gender"
          value={filter.gender ?? 'all'}
          onChange={(v) => onChange({ ...filter, gender: v === 'M' || v === 'F' ? v : undefined })}
        >
          {GENDERS.map((g) => (
            <ToggleButton key={g.value} label={g.label} value={g.value} />
          ))}
        </ToggleButtonGroup>
        <Selector
          label="Use case"
          isLabelHidden
          options={[
            { value: 'all', label: 'All use cases' },
            ...VOICE_USE_CASES.map((u) => ({ value: u, label: u })),
          ]}
          value={filter.useCase ?? 'all'}
          onChange={(v) => onChange({ ...filter, useCase: !v || v === 'all' ? undefined : v })}
        />
      </Stack>
    </Stack>
  )
}
