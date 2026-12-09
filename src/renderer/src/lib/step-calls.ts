import type { MessageBlock } from '@shared/blocks'
import { hostOf } from './research-view'
import { stepMillis } from './activity-view'
import { thinkingSummary } from './stream-view'
import { formatElapsed } from './turn-view'

/** One row of the template's `ChatToolCalls`, as plain data (the component adds the icons and layout). */
export type StepCall = {
  key: string
  name: string
  target?: string
  status: 'running' | 'complete' | 'error'
  duration?: string
  errorMessage?: string
  /** Text opened inline under the row (a tool result, the reasoning). */
  detail?: string
}

/** "340ms" under a second, else "4s", "1m 12s". */
export const stepDuration = (ms: number): string =>
  ms < 1000 ? `${Math.round(ms)}ms` : formatElapsed(ms)

const clean = <T extends object>(o: T): T =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T

function timed(block: MessageBlock): string | undefined {
  const ms = stepMillis(block, 0)
  return ms === undefined || ms === 0 ? undefined : stepDuration(ms)
}

function toolCall(b: Extract<MessageBlock, { type: 'tool-call' }>): StepCall {
  const useDetail = b.detail && !/^https?:/i.test(b.detail) && !b.label.includes(b.detail)
  const status = b.state === 'running' ? 'running' : b.state === 'failed' ? 'error' : 'complete'
  return clean({
    key: b.id,
    name: b.label,
    target: useDetail ? b.detail : undefined,
    status,
    duration: status === 'running' ? undefined : timed(b),
    errorMessage: status === 'error' ? b.result || 'Failed' : undefined,
    detail: b.result,
  } satisfies StepCall)
}

function thinkingCall(b: Extract<MessageBlock, { type: 'thinking' }>): StepCall {
  return clean({
    key: b.id,
    name: b.streaming ? 'Thinking' : 'Thought',
    target: b.streaming ? undefined : thinkingSummary(b.text) || undefined,
    status: b.streaming ? 'running' : 'complete',
    duration: b.streaming ? undefined : timed(b),
    detail: b.text.trim() === '' ? undefined : b.text,
  } satisfies StepCall)
}

function researchCall(b: Extract<MessageBlock, { type: 'research' }>): StepCall {
  const isPage = b.kind === 'page'
  const status = b.state === 'searching' ? 'running' : b.state === 'failed' ? 'error' : 'complete'
  const name = isPage
    ? status === 'running'
      ? 'Reading a page'
      : 'Read a page'
    : status === 'running'
      ? 'Searching the web'
      : 'Searched the web'
  return clean({
    key: b.id,
    name,
    target: isPage ? hostOf(b.url ?? b.query) : b.query,
    status,
    errorMessage: status === 'error' ? (b.error ?? 'The search did not finish.') : undefined,
  } satisfies StepCall)
}

/** The steps of a turn (reasoning, tools, web research) as rows for `ChatToolCalls`; other blocks are skipped. */
export function stepCalls(steps: readonly MessageBlock[]): StepCall[] {
  return steps.flatMap((b): StepCall[] => {
    if (b.type === 'tool-call') return [toolCall(b)]
    if (b.type === 'thinking') return [thinkingCall(b)]
    if (b.type === 'research') return [researchCall(b)]
    return []
  })
}
