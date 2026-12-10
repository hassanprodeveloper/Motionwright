import { useEffect, useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import { Text } from '@astryxdesign/core/Text'
import {
  isVoiceoverActive,
  voiceoverView,
  type VoiceoverBlockData,
} from '../../lib/voiceover-job-view'
import { CardShell } from './CardShell'

const BADGE = {
  queued: { label: 'Waiting', variant: 'neutral' },
  running: { label: 'Speaking', variant: 'info' },
  done: { label: 'Done', variant: 'success' },
  failed: { label: 'Failed', variant: 'error' },
  cancelled: { label: 'Cancelled', variant: 'neutral' },
  interrupted: { label: 'Interrupted', variant: 'warning' },
} as const

/** A voiceover being made in the background: lines done, elapsed and time left, the honest slow note, Cancel. */
export function VoiceoverBlock({
  block,
  onCancel,
}: {
  block: VoiceoverBlockData
  onCancel: () => void
}) {
  const [now, setNow] = useState(() => Date.now())
  const active = isVoiceoverActive(block)
  useEffect(() => {
    if (!active) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [active])
  const view = voiceoverView(block, now)
  return (
    <CardShell
      eyebrow="Voiceover"
      title={view.title}
      status={BADGE[block.state]}
      actions={view.canCancel ? <Button label="Cancel" onClick={onCancel} /> : undefined}
    >
      {view.timing && <Text type="supporting">{view.timing}</Text>}
      {view.note && <Text type="supporting">{view.note}</Text>}
      {(active || block.state === 'done') && (
        <ProgressBar
          label={view.title}
          isLabelHidden
          value={view.percent ?? 0}
          isIndeterminate={view.isIndeterminate}
          variant={block.state === 'done' ? 'success' : 'accent'}
          hasValueLabel={view.percent !== undefined}
        />
      )}
    </CardShell>
  )
}
