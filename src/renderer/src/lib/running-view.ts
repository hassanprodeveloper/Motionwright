import type { MessageBlock } from '@shared/blocks'
import type { Activity } from '@shared/blocks-stream'
import type { ChatStatus } from '@shared/chat'
import { activityLine } from './activity-view'
import { isVoiceoverActive } from './voiceover-job-view'

export type RunningItem = {
  id: string
  label: string
  detail: string
  /** 0 to 100 when a render reports it. */
  percent?: number
}

const ACTIVE = new Set(['queued', 'running', 'retrying'])
const STATE_TEXT = { queued: 'Queued', running: 'Rendering', retrying: 'Retrying' } as const

/**
 * What is running now in this chat: Claude's turn and every render still queued or running.
 * `liveBlocks` are the blocks of the turn in progress (they describe what Claude is doing).
 */
export function runningItems(
  blocks: readonly MessageBlock[],
  status: ChatStatus,
  liveBlocks: readonly MessageBlock[] = blocks,
  activity?: Activity,
): RunningItem[] {
  const items: RunningItem[] = []
  if (status === 'thinking')
    items.push({ id: 'turn', label: 'Claude', detail: activityLine(liveBlocks, activity) })
  for (const b of blocks) {
    if (b.type === 'voiceover' && isVoiceoverActive(b)) {
      items.push({
        id: b.id,
        label: 'Voiceover',
        detail: b.state === 'queued' ? 'Waiting' : `${b.done} of ${b.total} lines`,
        ...(b.state === 'running' && b.total > 0 && b.phase !== 'finishing'
          ? { percent: Math.round((b.done / b.total) * 100) }
          : {}),
      })
      continue
    }
    if (b.type !== 'progress' || !ACTIVE.has(b.state)) continue
    const state = STATE_TEXT[b.state as keyof typeof STATE_TEXT]
    items.push({
      id: b.id,
      label: b.stage === 'draft' ? 'Draft render' : 'Final render',
      detail: b.label || state,
      percent:
        b.state === 'running' && b.fraction !== undefined
          ? Math.round(b.fraction * 100)
          : undefined,
    })
  }
  return items
}
