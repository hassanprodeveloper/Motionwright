import { Badge } from '@astryxdesign/core/Badge'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { DestinationPreset } from '@shared/presets/schema'
import { limitRows, safeAreaCaption, summaryLines } from '../lib/preset-view'

/** Read-only size, length and platform facts of a destination, with documented and app-default values told apart. */
export function PresetSummary({ preset }: { preset: DestinationPreset }) {
  return (
    <Stack gap={2}>
      {summaryLines(preset).map((line) => (
        <Text key={line}>{line}</Text>
      ))}
      <Text type="supporting">{safeAreaCaption(preset.safeArea)}</Text>
      {limitRows(preset).map((row) => (
        <Stack key={row.field} direction="horizontal" gap={2} align="center">
          <Badge label={row.badge} variant={row.status === 'documented' ? 'success' : 'neutral'} />
          <Text type="supporting">
            {row.field}: {row.value}
          </Text>
        </Stack>
      ))}
      {preset.notes.map((note) => (
        <Text key={note} type="supporting">
          {note}
        </Text>
      ))}
    </Stack>
  )
}
