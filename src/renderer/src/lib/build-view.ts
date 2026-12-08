import type { MessageBlock } from '@shared/blocks'
import type { Media } from '@shared/still'

type Progress = Extract<MessageBlock, { type: 'progress' }>
type Result = Extract<MessageBlock, { type: 'result' }>

/** Address of a version file served by the app-media protocol (ADR 0016). */
export const mediaUrl = (generationId: string, file: string): string =>
  `app-media://${generationId}/${file}`

const STATE_TEXT: Partial<Record<Progress['state'], string>> = {
  queued: 'Queued',
  done: 'Done',
  failed: 'Failed',
  cancelled: 'Cancelled',
  interrupted: 'Interrupted',
}

const STILL_NAMES = { image: 'Image', slider: 'Slider', pdf: 'PDF post' } as const
const isStill = (media: Media | undefined): media is keyof typeof STILL_NAMES =>
  media !== undefined && media !== 'video'

function resultTitle(b: Result): string {
  if (isStill(b.media)) return `${STILL_NAMES[b.media]} ${b.versionId}`
  return b.stage === 'draft' ? `Draft of ${b.versionId}` : `Final video ${b.versionId}`
}

export type ProgressView = {
  title: string
  detail: string
  percent?: number
  isIndeterminate: boolean
  canCancel: boolean
  canRetry: boolean
}

/** What the progress block shows. Without a fraction it falls back to stage text, with no percentage. */
export function progressView(b: Progress): ProgressView {
  const active = b.state === 'running' || b.state === 'queued' || b.state === 'retrying'
  const hasFraction = b.state === 'running' && b.fraction !== undefined
  return {
    title: isStill(b.media)
      ? 'Exporting'
      : b.stage === 'draft'
        ? 'Making the draft'
        : 'Making the final video',
    detail: b.label || STATE_TEXT[b.state] || 'Working',
    percent:
      b.state === 'done' ? 100 : hasFraction ? Math.round((b.fraction ?? 0) * 100) : undefined,
    isIndeterminate: active && !hasFraction,
    canCancel: b.state === 'running' || b.state === 'queued',
    canRetry: b.state === 'cancelled' || b.state === 'interrupted',
  }
}

export type ResultView = {
  title: string
  needsDecision: boolean
  /** True for the current final: the user can still ask for a change, which starts the next version. */
  canRequestChanges: boolean
  isRemoved: boolean
  note?: string
  aspectRatio: string
}

/** `currentVersionId` is the newest version; only that version can be decided on or changed (ADR 0010). */
export function resultView(b: Result, currentVersionId?: string): ResultView {
  const isRemoved = b.removed === true
  const isCurrent = currentVersionId === undefined || b.versionId === currentVersionId
  const decided =
    b.decision === 'approved' ? 'Approved' : b.decision ? 'Changes requested' : undefined
  return {
    title: resultTitle(b),
    needsDecision: b.stage === 'draft' && !b.decision && !isRemoved && isCurrent,
    canRequestChanges:
      b.stage === 'final' &&
      !b.decision &&
      !isRemoved &&
      currentVersionId !== undefined &&
      b.versionId === currentVersionId,
    isRemoved,
    note: isRemoved ? 'Removed by roll back' : b.stage === 'draft' ? decided : undefined,
    aspectRatio: `${b.width} / ${b.height}`,
  }
}
