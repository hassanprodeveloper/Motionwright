import type { RefreshOutcome } from '@shared/voiceover'
import type { Builder } from '../build/builder'
import type { GenerationStore } from '../generations/store'
import type { VersionStore } from '../versions/store'
import type { AudioWiring } from './types'

type Deps = {
  store: GenerationStore
  versions: VersionStore
  audio: AudioWiring | undefined
  builder: () => Builder
  isBusy: (id: string) => boolean
  /** Runs work while the chat shows the generation busy. */
  whileBusy: (id: string, work: () => Promise<void>) => Promise<void>
  /** Marks a failed render block in the chat. */
  failBlock: (id: string, blockId: string) => Promise<void>
}

const failed = (error: string): RefreshOutcome => ({ state: 'failed', error })
const skipped = (reason: string): RefreshOutcome => ({ state: 'skipped', reason })

/**
 * Speaks a video's narration again and saves the result as a NEW version (spec 021, ADR 0010): a draft first; a
 * final too only when the current version was already final. Without the agent: the deterministic delivery layer only.
 */
export function createRefreshVoiceover(deps: Deps) {
  const active = new Set<string>()
  const run = async (id: string): Promise<RefreshOutcome> => {
    if (deps.isBusy(id)) return failed('Wait for the current work on this video to finish.')
    if ((await deps.store.get(id))?.kind !== 'video') return skipped('It is not a video.')
    const current = await deps.versions.current(id)
    if (!current) return skipped('It has not been rendered yet.')
    if (!deps.audio) return failed('Audio is not available.')
    let outcome: RefreshOutcome = failed('Nothing ran.')
    await deps.whileBusy(id, async () => {
      const audio = await deps.audio?.tools(id).refresh()
      if (!audio?.ok) {
        outcome = audio?.skipped ? skipped(audio.error) : failed(audio?.error ?? 'No audio tools.')
        return
      }
      const done = await deps.builder().refreshVoiceover(id, current.stage === 'final')
      if (done.state === 'done')
        outcome = { state: 'done', versionId: done.versionId, final: current.stage === 'final' }
      else if (done.state === 'failed') {
        await deps.failBlock(id, done.blockId)
        outcome = failed(done.error)
      } else outcome = failed('The render was cancelled.')
    })
    return outcome
  }
  return async (id: string): Promise<RefreshOutcome> => {
    if (active.has(id)) return failed('Wait for the current work on this video to finish.')
    active.add(id)
    try {
      return await run(id)
    } finally {
      active.delete(id)
    }
  }
}
