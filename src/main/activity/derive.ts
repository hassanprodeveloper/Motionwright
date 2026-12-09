import type { MessageBlock } from '@shared/blocks'
import { ACTIVITY_LIMIT } from '@shared/activity'
import type { ActivityRun, RunStep } from '@shared/activity'

type Block<T extends MessageBlock['type']> = Extract<MessageBlock, { type: T }>
const STEP_MAX = 20

const stepOf = (b: MessageBlock): RunStep | undefined => {
  if (b.type === 'tool-call')
    return {
      ...(b.at !== undefined ? { at: b.at } : {}),
      label: b.label,
      ...(b.detail ? { detail: b.detail } : {}),
      state: b.state,
      ...(b.at !== undefined && b.endedAt !== undefined
        ? { ms: Math.max(0, b.endedAt - b.at) }
        : {}),
    }
  if (b.type === 'result')
    return {
      ...(b.at !== undefined ? { at: b.at } : {}),
      label: `Saved version ${b.versionId}`,
      state: 'done',
    }
  if (b.type === 'error')
    return {
      ...(b.at !== undefined ? { at: b.at } : {}),
      label: 'Error',
      detail: b.message,
      state: 'failed',
    }
  return undefined
}

const stepsOf = (blocks: MessageBlock[]): RunStep[] =>
  blocks.flatMap((b) => stepOf(b) ?? []).slice(0, STEP_MAX)

type Generation = { id: string; title: string }

/** Renders of one generation: each `progress` block, with the blocks up to the next render as its story. */
function renderRuns(g: Generation, blocks: MessageBlock[]): ActivityRun[] {
  const starts = blocks.flatMap((b, i) => (b.type === 'progress' ? [i] : []))
  return starts.map((start, n) => {
    const p = blocks[start] as Block<'progress'>
    const region = blocks.slice(start + 1, starts[n + 1] ?? blocks.length)
    const end = region.find((b) => b.type === 'result' || b.type === 'error')
    const failure = region.find((b): b is Block<'error'> => b.type === 'error')
    const error = failure?.message ?? (p.state === 'failed' ? p.label || undefined : undefined)
    const isOver = p.state !== 'running' && p.state !== 'queued' && p.state !== 'retrying'
    return {
      id: `${g.id}:${p.id}`,
      generationId: g.id,
      generationTitle: g.title,
      kind: 'render',
      stage: p.stage,
      ...(p.media ? { media: p.media } : {}),
      status: p.state,
      ...(p.fraction !== undefined ? { fraction: p.fraction } : {}),
      ...(p.label ? { label: p.label } : {}),
      ...(p.at !== undefined ? { startedAt: p.at } : {}),
      ...(isOver && end?.at !== undefined ? { endedAt: end.at } : {}),
      ...(error ? { error } : {}),
      isLatestRender: n === starts.length - 1,
      steps: stepsOf(region),
    } satisfies ActivityRun
  })
}

const TURN_STATUS = { done: 'done', stopped: 'cancelled', failed: 'failed' } as const

/** Finished agent turns (spec 024 `turn` blocks), with the tool calls made inside their time span. */
function agentRuns(g: Generation, blocks: MessageBlock[]): ActivityRun[] {
  return blocks.flatMap((b): ActivityRun[] => {
    if (b.type !== 'turn') return []
    const inside = blocks.filter(
      (x) =>
        x.type === 'tool-call' && x.at !== undefined && x.at >= b.startedAt && x.at <= b.endedAt,
    )
    return [
      {
        id: `${g.id}:${b.id}`,
        generationId: g.id,
        generationTitle: g.title,
        kind: 'agent',
        status: TURN_STATUS[b.state],
        startedAt: b.startedAt,
        endedAt: b.endedAt,
        isLatestRender: false,
        steps: stepsOf(inside),
      },
    ]
  })
}

/** Background voiceovers (spec 047): one run per `voiceover` block. */
function voiceoverRuns(g: Generation, blocks: MessageBlock[]): ActivityRun[] {
  return blocks.flatMap((b): ActivityRun[] =>
    b.type !== 'voiceover'
      ? []
      : [
          {
            id: `${g.id}:${b.id}`,
            generationId: g.id,
            generationTitle: g.title,
            kind: 'voiceover',
            status: b.state,
            ...(b.total > 0 ? { fraction: Math.min(1, b.done / b.total) } : {}),
            label: `Voiceover ${b.done} of ${b.total} lines`,
            ...((b.startedAt ?? b.at) !== undefined ? { startedAt: b.startedAt ?? b.at } : {}),
            ...(b.endedAt !== undefined ? { endedAt: b.endedAt } : {}),
            ...(b.state === 'failed' && b.note ? { error: b.note } : {}),
            isLatestRender: false,
            steps: [],
          } satisfies ActivityRun,
        ],
  )
}

export const deriveRuns = (g: Generation, blocks: MessageBlock[]): ActivityRun[] => [
  ...renderRuns(g, blocks),
  ...voiceoverRuns(g, blocks),
  ...agentRuns(g, blocks),
]

/** Newest start first (undated last), capped. */
export const newestFirst = (runs: ActivityRun[]): ActivityRun[] =>
  [...runs].sort((a, b) => (b.startedAt ?? -1) - (a.startedAt ?? -1)).slice(0, ACTIVITY_LIMIT)
