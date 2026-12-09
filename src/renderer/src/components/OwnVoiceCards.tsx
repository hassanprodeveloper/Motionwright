import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Grid } from '@astryxdesign/core/Grid'
import { Heading } from '@astryxdesign/core/Heading'
import { Section } from '@astryxdesign/core/Section'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { VoiceUpload } from '@shared/ipc/contract-voices'
import { durationLabel } from '../lib/library-view'
import { AudioPreview } from './AudioPreview'

type Props = {
  uploads: readonly VoiceUpload[]
  /** Id of the chosen own voice, if any. */
  selectedId?: string | undefined
  previewUrl: (id: string) => Promise<string | null>
  onSelect: (id: string) => void
}

/** The user's own voices as playable, selectable cards, shown above the samples in the picker. */
export function OwnVoiceCards({ uploads, selectedId, previewUrl, onSelect }: Props) {
  if (uploads.length === 0) return null
  return (
    <Stack gap={3}>
      <Heading level={3}>My voices</Heading>
      <div role="list" aria-label="My voices">
        <Grid columns={{ minWidth: 240, repeat: 'fill' }} gap={4}>
          {uploads.map((v) => (
            <div key={v.id} role="listitem" style={{ minWidth: 0 }}>
              <Card padding={0} variant={selectedId === v.id ? 'orange' : 'default'}>
                <Section variant="transparent" padding={4}>
                  <Stack gap={3}>
                    <Stack direction="horizontal" gap={2} vAlign="center" hAlign="between">
                      <Heading level={3} maxLines={1}>
                        {v.name}
                      </Heading>
                      <AudioPreview label={v.name} getUrl={() => previewUrl(v.id)} />
                    </Stack>
                    <Stack direction="horizontal" gap={2} vAlign="center">
                      <Badge label="My voice" variant="neutral" />
                      <Text type="supporting" size="sm">
                        {durationLabel(v.seconds)}
                      </Text>
                    </Stack>
                    <Button
                      label={selectedId === v.id ? 'Chosen' : 'Choose'}
                      aria-label={`Choose ${v.name}`}
                      aria-pressed={selectedId === v.id}
                      size="sm"
                      variant={selectedId === v.id ? 'primary' : 'secondary'}
                      onClick={() => onSelect(v.id)}
                    />
                  </Stack>
                </Section>
              </Card>
            </div>
          ))}
        </Grid>
      </div>
    </Stack>
  )
}
