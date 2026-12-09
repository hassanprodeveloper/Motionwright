import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { useVoiceover } from '../lib/use-voiceover'
import { progressOf } from '../lib/voiceover-view'
import { VoiceoverRow } from './VoiceoverRow'
import { EmptyState } from './states/EmptyState'
import { ErrorState } from './states/ErrorState'
import { GeneratingState } from './states/GeneratingState'
import { LoadingState } from './states/LoadingState'

/** "Re-voice all videos" (spec 021): speaks each video's narration again and saves a new version. Old versions stay. */
export function VoiceoverPanel({ v }: { v: ReturnType<typeof useVoiceover> }) {
  const eligible = v.videos.filter((x) => x.eligible)
  const ids = eligible.map((x) => x.id)
  const waiting = ids.filter((id) => {
    const k = v.states[id]?.kind
    return k !== 'done'
  })
  const p = progressOf(ids, v.states)
  return (
    <Card>
      <Stack gap={3}>
        <Stack direction="horizontal" gap={3}>
          <Heading level={2}>Re-voice videos</Heading>
          <Button
            label={`Re-voice all videos (${String(waiting.length)})`}
            isDisabled={v.isRunning || waiting.length === 0}
            onClick={() => void v.run(waiting)}
          />
        </Stack>
        <Text type="supporting">
          Speaks each narration again with more natural pacing. Every video gets a new version; the
          old ones stay and you can roll back. A video that was only a draft stays a draft.
        </Text>
        {v.error && <ErrorState message={v.error} onRetry={() => void v.retry()} />}
        {v.isRunning && (
          <GeneratingState
            label="Re-voicing videos"
            detail={`${String(p.finished)} of ${String(p.total)} done${p.failed ? `, ${String(p.failed)} failed` : ''}`}
            percent={p.percent}
          />
        )}
        {!v.error && v.isLoaded && v.videos.length === 0 && (
          <EmptyState
            title="No videos to re-voice"
            description="Videos with a preset voice appear here."
            isCompact
          />
        )}
        {!v.error && !v.isLoaded && <LoadingState rows={2} />}
        {v.videos.map((video) => (
          <VoiceoverRow
            key={video.id}
            video={video}
            state={v.states[video.id] ?? { kind: 'idle' }}
            isBusy={v.isRunning}
            onRun={() => void v.run([video.id])}
          />
        ))}
      </Stack>
    </Card>
  )
}
