import type { MessageBlock } from '@shared/blocks'
import type { Activity } from '@shared/blocks-stream'

const host = (value: string): string => {
  try {
    return new URL(value).hostname.replace(/^www\./, '')
  } catch {
    return value
  }
}

const percent = (f?: number): string => (f === undefined ? '' : ` ${Math.round(f * 100)}%`)

/** A tool row's text: its plain label, with the one-line detail when the label does not already say it. */
export const toolText = (b: Extract<MessageBlock, { type: 'tool-call' }>): string =>
  b.detail && !b.label.includes(b.detail) ? `${b.label}: ${b.detail}` : b.label

/**
 * The one line that says what Claude is doing now. The main process names it (`activity.label`); when it
 * does not, it is read from the newest active block of the turn (a render, a web read, ...).
 */
export function activityLine(blocks: readonly MessageBlock[], activity?: Activity): string {
  if (activity?.kind === 'retrying' && activity.label) return `${activity.label}…`
  for (let i = blocks.length - 1; i >= 0; i--) {
    const b = blocks[i]
    if (b?.type === 'text' && b.role === 'agent' && b.streaming) return 'Writing…'
    if (b?.type === 'tool-call' && b.state === 'running') return `${toolText(b)}…`
    if (b?.type === 'thinking' && b.streaming) return 'Thinking…'
    if (b?.type === 'research' && b.state === 'searching')
      return b.kind === 'page' && b.url
        ? `Reading page ${host(b.url)}…`
        : `Searching the web for ${b.query}…`
    if (
      b?.type === 'progress' &&
      (b.state === 'running' || b.state === 'queued' || b.state === 'retrying')
    ) {
      const what = b.stage === 'draft' ? 'draft' : 'final video'
      return b.state === 'queued'
        ? `Render of the ${what} is queued…`
        : `Rendering ${what}${percent(b.fraction)}…`
    }
  }
  if (activity?.label) return `${activity.label}…`
  if (activity?.kind === 'writing') return 'Writing…'
  return activity?.kind === 'thinking' ? 'Thinking…' : 'Working…'
}

/** Milliseconds a step took: its own start and end, or up to `now` while it runs. */
export function stepMillis(block: MessageBlock, now: number): number | undefined {
  if (block.type !== 'tool-call' && block.type !== 'thinking') return undefined
  if (block.at === undefined) return undefined
  const running = block.type === 'tool-call' ? block.state === 'running' : block.streaming
  const end = block.endedAt ?? (running ? now : undefined)
  return end === undefined ? undefined : Math.max(0, end - block.at)
}
