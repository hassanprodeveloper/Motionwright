import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { VoicePackActionId, VoicePackView } from '../lib/voice-pack-view'
import { GeneratingState } from './states/GeneratingState'

type Props = { view: VoicePackView; onAction: (id: VoicePackActionId) => void }

/** Setup card for the optional voice pack: download, import from a file, or skip (spec 038). */
export function VoicePackCard({ view, onAction }: Props) {
  return (
    <Card variant={view.isProminent ? 'orange' : 'default'}>
      <Stack gap={3}>
        <Heading level={2}>{view.title}</Heading>
        <Text>{view.copy}</Text>
        <MetadataList orientation="horizontal">
          {view.facts.map((f) => (
            <MetadataListItem key={f.label} label={f.label}>
              <Text>{f.value}</Text>
            </MetadataListItem>
          ))}
        </MetadataList>
        {view.rightsNote && <Text type="supporting">{view.rightsNote}</Text>}
        {view.kind === 'downloading' && (
          <GeneratingState label={view.copy} percent={view.percent} />
        )}
        {view.error && <Text type="supporting">{view.error}</Text>}
        {view.actions.length > 0 && (
          <Stack direction="horizontal" gap={2}>
            {view.actions.map((a, i) => (
              <Button
                key={a.id + a.label}
                label={a.label}
                variant={i === 0 && a.id !== 'cancel' && view.isProminent ? 'primary' : 'secondary'}
                isLoading={a.id === 'import' && view.isImporting}
                isDisabled={view.isImporting && a.id !== 'import'}
                onClick={() => onAction(a.id)}
              />
            ))}
          </Stack>
        )}
      </Stack>
    </Card>
  )
}
