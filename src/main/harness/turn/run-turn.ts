import type { Activity } from '@shared/blocks-stream'
import type { EngineFailure } from '@shared/engine'
import type { ChatBlock } from '@shared/chat-blocks'
import type { TurnLimiter, Release } from './limiter'
import type { SessionWriter } from './session-writer'
import type { ToolLabeler } from './tool-label'
import type { TurnDeps } from './types'
import type { TurnOutcome } from './end-status'
import { batchPrompt } from './batch-prompt'
import type { Batch } from './batch-prompt'
import { runEngine } from './run-engine'
import { recordBatch } from './record-batch'
import { createStreamBlocks } from './stream-blocks'
import { turnContext } from './turn-context'

export type TurnEnv = {
  deps: TurnDeps
  limiter: TurnLimiter
  writer: SessionWriter
  label: ToolLabeler
  /** Waiting user messages of the session (the activity's `queued`). */
  queued: (sessionId: string) => number
  /** Marks the session's engine turn as running (the engine was started) or not. */
  setRunning: (sessionId: string, on: boolean) => void
}

const message = (err: unknown): string => (err instanceof Error ? err.message : String(err))

/**
 * One turn of a session (spec 047 AC-16..AC-22, AC-34): record the batch, status `working`, wait for a slot,
 * resolve the input, run the engine with a per-turn tool endpoint, then close every open block, add the
 * `turn` block and an `error` block when it failed. Returns the outcome; never throws.
 */
export async function runTurn(
  env: TurnEnv,
  sessionId: string,
  batch: Batch,
  signal: AbortSignal,
): Promise<TurnOutcome> {
  const { deps, writer } = env
  const turnId = deps.newId()
  const startedAt = deps.now()
  const activity = (a: Omit<Activity, 'queued'>): Activity => ({
    ...a,
    queued: env.queued(sessionId),
  })
  const turnClock = { startedAt }
  const working = (a: Omit<Activity, 'queued'>) =>
    writer.status(sessionId, {
      status: 'working',
      unread: false,
      activity: activity(a),
      turn: turnClock,
    })
  // The FIFO place is taken synchronously, before any await, so slots go in the order turns were
  // started (AC-24) however long the steps below take for each session.
  const full =
    env.limiter.waiting().length > 0 ||
    env.limiter.running() >= deps.settings.current().maxConcurrentTurns
  const slot = env.limiter.acquire(sessionId, signal)
  slot.catch(() => undefined) // awaited below; an abort while waiting must not count as unhandled
  let release: Release | undefined
  let outcome: TurnOutcome = 'stopped'
  let error: { message: string; canRetry: boolean } | undefined
  let failure: EngineFailure | undefined
  let close: (() => Promise<void>) | undefined
  const blocks = createStreamBlocks({
    sessionId,
    chat: deps.chat,
    activity: (a) =>
      void deps.bus.session({
        sessionId,
        type: 'status',
        status: 'working',
        activity: activity(a),
      }),
    label: env.label,
    now: deps.now,
    newId: deps.newId,
    throttleMs: deps.throttleMs ?? 50,
  })
  let before: ChatBlock[]
  try {
    await working(
      full ? { kind: 'idle', label: 'Waiting for another chat to finish' } : { kind: 'thinking' },
    )
    before = (await deps.chat.read(sessionId)).blocks
    await recordBatch(deps, sessionId, batch)
    release = await slot
    if (full) await working({ kind: 'thinking' })
    const prompt = await batchPrompt(deps, sessionId, batch).catch((err: unknown) => {
      error = { message: message(err), canRetry: false }
      return undefined
    })
    const session = prompt && (await deps.sessions.get(sessionId))
    if (!prompt) outcome = 'failed'
    else if (session) {
      const { systemPrompt, bearings } = await turnContext(deps, session)
      const endpoint = await deps.tools.openTurn(sessionId, turnId, signal)
      close = endpoint.close
      const { serverName, url, token, allowedTools } = endpoint
      const input = { prompt: prompt.text, images: prompt.images, systemPrompt, bearings, signal }
      const mcp = { serverName, url, token, allowedTools }
      const r = await runEngine({
        session,
        engine: deps.engineFor(session),
        input: { ...input, workingDir: deps.sessionDir(sessionId), mcp },
        before,
        blocks,
        writer,
        newId: deps.newId,
        onStart: () => env.setRunning(sessionId, true),
      })
      outcome = r.outcome
      if (r.error !== undefined) error = { message: r.error, canRetry: true }
      failure = r.failure
    }
  } catch (err) {
    outcome = signal.aborted ? 'stopped' : 'failed'
    if (outcome === 'failed') error = { message: message(err), canRetry: true }
  } finally {
    await blocks.finish().catch(() => undefined)
    const at = deps.now()
    // A temporary failure waits and carries on (spec 054 AC-16) instead of showing an error.
    const waiting =
      outcome === 'failed' && error && failure && deps.autoRetry
        ? await deps.autoRetry.handle(sessionId, failure, error.message).catch(() => false)
        : false
    if (outcome === 'failed' && error && !waiting)
      await deps.chat
        .add(sessionId, { type: 'error', at, id: deps.newId(), ...error })
        .catch(() => undefined)
    const turn = { type: 'turn', at, id: turnId, startedAt, endedAt: at, state: outcome } as const
    await deps.chat.add(sessionId, turn).catch(() => undefined)
    await close?.().catch(() => undefined)
    if (release) release()
    else void slot.then((r) => r()).catch(() => undefined) // granted after an early failure
    env.setRunning(sessionId, false)
  }
  return outcome
}
