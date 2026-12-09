import { randomUUID } from 'node:crypto'
import type { MessageBlock } from '@shared/blocks'
import { createJobQueue, type JobQueue } from '../jobs/queue'
import { estimate, voiceNote, type Measure, type SpeakProgress } from './voice-eta'

/** Where a voice job shows itself: the chat block and the agent's follow-up message. */
export type VoiceSink = {
  add: (id: string, block: MessageBlock) => Promise<void>
  patch: (id: string, blockId: string, patch: Record<string, unknown>) => Promise<void>
  /** Gives the agent a message at the next free moment (a silent turn). */
  notify: (id: string, text: string) => void
}

/** The work of one voice job. Returns what the agent is told when it finishes; throws to fail. */
export type VoiceRun = (o: {
  signal: AbortSignal
  onProgress: (p: SpeakProgress) => void
  /** Speech is made; captions and the soundtrack follow. */
  onFinishing: () => void
}) => Promise<{ text: string; seconds: number }>

const NOTICE = '[App notice, not from the user] '
const stale = (b: MessageBlock): boolean =>
  b.type === 'voiceover' && (b.state === 'queued' || b.state === 'running')

/**
 * Runs voiceovers as background jobs (spec 047): one at a time across the app, live status in the chat block,
 * and one follow-up message to the agent when a job ends. Everything the user sees is measured, never guessed.
 */
export function createVoiceJobs(queue: JobQueue = createJobQueue({ voice: 1 })) {
  let sink: VoiceSink | undefined
  const jobs = new Map<string, { jobId: string; blockId: string }>()

  async function start(
    id: string,
    plan: { total: number },
    run: VoiceRun,
  ): Promise<{ ahead: number }> {
    if (!sink) throw new Error('Background voiceover is not connected.')
    const out = sink
    const earlier = jobs.get(id)
    if (earlier) queue.cancel(earlier.jobId) // the new script replaces it; finished lines are reused
    const ahead = queue
      .list()
      .filter((j) => j.kind === 'voice' && (j.state === 'queued' || j.state === 'running')).length
    const blockId = randomUUID()
    await out.add(id, {
      type: 'voiceover',
      id: blockId,
      state: 'queued',
      done: 0,
      total: plan.total,
    })
    let chain: Promise<unknown> = Promise.resolve()
    const patch = (p: Record<string, unknown>): void => {
      chain = chain.then(() => out.patch(id, blockId, p)).catch(() => undefined)
    }
    const handle = queue.enqueue('voice', id, async (ctx) => {
      const startedAt = Date.now()
      patch({ state: 'running', startedAt, phase: 'speaking' })
      const measures: Measure[] = []
      const result = await run({
        signal: ctx.signal,
        onProgress: (p) => {
          if (p.measure) measures.push(p.measure)
          const e = estimate(measures, p.remainingWords)
          ctx.report({ done: p.linesDone, total: p.linesTotal })
          patch({
            done: p.linesDone,
            total: p.linesTotal,
            ...(e.etaSeconds !== undefined ? { etaSeconds: Math.round(e.etaSeconds) } : {}),
            slow: e.slow,
            note: voiceNote(e.slow) ?? '',
          })
        },
        onFinishing: () => patch({ phase: 'finishing', etaSeconds: undefined }),
      })
      patch({
        state: 'done',
        endedAt: Date.now(),
        seconds: result.seconds,
        phase: undefined,
        etaSeconds: undefined,
      })
      await chain
      out.notify(
        id,
        `${NOTICE}The voiceover you queued is finished.\n${result.text}\nNow time the scenes to these sentence times, set the composition length to the soundtrack length, and render a draft.`,
      )
    })
    jobs.set(id, { jobId: handle.id, blockId })
    void handle.done.then(async () => {
      const view = queue.get(handle.id)
      if (jobs.get(id)?.jobId === handle.id) jobs.delete(id)
      if (view?.state === 'failed') {
        patch({
          state: 'failed',
          endedAt: Date.now(),
          note: view.error ?? 'It could not be made.',
          phase: undefined,
        })
        await chain
        out.notify(
          id,
          `${NOTICE}The voiceover could not be finished: ${view.error ?? 'unknown error'}. The lines already spoken were kept, so calling make_voiceover again continues where it stopped. Tell the user in one plain line and offer to try again.`,
        )
      } else if (view?.state === 'cancelled') {
        patch({ state: 'cancelled', endedAt: Date.now(), note: '', phase: undefined })
        await chain
        if (jobs.get(id) === undefined)
          out.notify(
            id,
            `${NOTICE}The user cancelled the voiceover. Do not make it again unless they ask.`,
          )
      }
    })
    return { ahead }
  }

  return {
    attach: (s: VoiceSink): void => void (sink = s),
    start,
    /** Cancels the generation's queued or running voiceover. False when there is none. */
    cancel: (id: string): boolean => {
      const j = jobs.get(id)
      if (j) queue.cancel(j.jobId)
      return j !== undefined
    },
    isActive: (id: string): boolean => queue.active('voice', id) !== undefined,
    /** Marks voiceover blocks left running by a closed app as interrupted. */
    settle: async (id: string, blocks: readonly MessageBlock[]): Promise<void> => {
      if (queue.active('voice', id)) return
      for (const b of blocks)
        if (stale(b))
          await sink?.patch(id, b.id, {
            state: 'interrupted',
            note: 'The app closed while this was being made. Ask for the voiceover again; finished lines are reused.',
          })
    },
  }
}
export type VoiceJobs = ReturnType<typeof createVoiceJobs>
