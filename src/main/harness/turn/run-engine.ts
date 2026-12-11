import type { ChatBlock } from '@shared/chat-blocks'
import type { EngineEvent, EngineFailure } from '@shared/engine'
import type { Engine, EngineTurnInput } from '../../engine/port'
import type { Session } from '@shared/sessions'
import type { TurnOutcome } from './end-status'
import type { SessionWriter } from './session-writer'
import type { StreamBlocks } from './stream-blocks'
import { transcriptOf } from './transcript'

type Terminal = Extract<EngineEvent, { type: 'done' | 'error' }>
type Ids = Pick<EngineTurnInput, 'engineSessionId' | 'newEngineSessionId' | 'transcript'>

export type EngineRun = {
  session: Session
  engine: Engine
  /** The turn input without session ids or transcript. */
  input: Omit<EngineTurnInput, keyof Ids>
  /** The chat before this turn's messages (for a transcript). */
  before: readonly ChatBlock[]
  blocks: StreamBlocks
  writer: SessionWriter
  newId: () => string
  /** Called right before the engine starts (the session counts as running from then on). */
  onStart: () => void
}

const transcript = (before: readonly ChatBlock[]): string | undefined =>
  transcriptOf(before) || undefined

/** Runs one engine turn into the chat blocks; returns its terminal event (a missing one is `failed`). */
async function drive(engine: Engine, input: EngineTurnInput, blocks: StreamBlocks) {
  let last: Terminal | undefined
  for await (const e of engine.runTurn(input)) {
    if (e.type === 'done' || e.type === 'error') last = e
    else await blocks.handle(e)
  }
  const fallback: Terminal = { type: 'error', message: 'The engine stopped without an answer.' }
  return last ?? fallback
}

/**
 * Runs the engine for one turn with the chat context rules (spec 047 AC-22, AC-38..AC-40): continue the
 * saved engine session; else make an id, save it first and start it; an engine without resume gets the
 * transcript instead. A lost session is rebuilt once under a new saved id with the transcript.
 */
export async function runEngine(
  r: EngineRun,
): Promise<{ outcome: TurnOutcome; error?: string; failure?: EngineFailure }> {
  const { session, engine, writer } = r
  const resume = engine.capabilities.resume
  const fresh = async (): Promise<string> => {
    const id = r.newId()
    await writer.update(session.id, { engineSessionId: id })
    return id
  }
  let ids: Ids = !resume
    ? { transcript: transcript(r.before) }
    : session.engineSessionId
      ? { engineSessionId: session.engineSessionId }
      : { newEngineSessionId: await fresh() }
  r.onStart()
  for (let attempt = 0; ; attempt++) {
    const last = await drive(engine, { ...r.input, ...ids }, r.blocks)
    if (last.type === 'done') {
      const current = ids.engineSessionId ?? ids.newEngineSessionId
      if (resume && last.engineSessionId && last.engineSessionId !== current)
        await writer.update(session.id, { engineSessionId: last.engineSessionId })
      return { outcome: 'done' }
    }
    if (r.input.signal.aborted || last.code === 'cancelled') return { outcome: 'stopped' }
    if (last.code === 'session-lost' && resume && attempt === 0) {
      ids = { newEngineSessionId: await fresh(), transcript: transcript(r.before) }
      continue
    }
    return {
      outcome: 'failed',
      error: last.message,
      ...(last.failure ? { failure: last.failure } : {}),
    }
  }
}
