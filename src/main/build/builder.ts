import type { MessageBlock } from '@shared/blocks'
import type { RenderStage } from '@shared/render'
import type { ToolHost } from '../agent/port'
import type { AudioLive } from '../audio/live'
import { errorBlock } from '../chat/log'
import { runRender } from './run'
import { runStill } from './run-still'
import type { BuildDeps, RunOutcome } from './run'
import { createBuildSession } from './session'

export type Builder = {
  /** The agent's build tools for one turn. */
  session: (
    id: string,
    isPlanApproved: () => Promise<boolean>,
    request?: string,
    audioLive?: AudioLive,
  ) => Pick<ToolHost, 'call'>
  /** Renders the final video after the user approved the draft. Never throws. */
  final: (id: string) => Promise<void>
  /**
   * Renders a draft as a NEW version for a voiceover refresh, then the final too when `alsoFinal` (the video had been
   * approved before). Never touches an older version. Never throws.
   */
  refreshVoiceover: (id: string, alsoFinal: boolean) => Promise<RunOutcome>
  /** Re-runs the render that failed, was cancelled or was interrupted. False when there is none. */
  retry: (id: string, blocks: readonly MessageBlock[]) => Promise<boolean>
  /** True when the last error block shown for this generation came from a render. */
  hasRetry: (id: string) => boolean
  cancel: (id: string) => void
  /** Marks progress blocks left running by a closed app as interrupted and removes their temporary files. */
  interrupt: (id: string, blocks: readonly MessageBlock[]) => Promise<void>
}

const LIVE = ['queued', 'running', 'retrying']
const RETRYABLE = ['failed', 'cancelled', 'interrupted']

/** Orchestrates renders for the chat: the agent's draft, the app's final, retry, cancel and interrupted. */
export function createBuilder(deps: BuildDeps): Builder {
  const retryStage = new Map<string, RenderStage>()
  const noun = (stage: RenderStage): string => (stage === 'draft' ? 'draft' : 'final video')

  async function render(id: string, stage: RenderStage): Promise<void> {
    retryStage.delete(id)
    const kind = (await deps.generations.get(id))?.kind ?? 'video'
    const out = kind === 'video' ? await runRender(deps, id, stage) : await runStill(deps, id, kind)
    if (out.state === 'failed') {
      await deps.patch(id, out.blockId, { state: 'failed', label: '' })
      const what =
        kind === 'video' ? `The ${noun(stage)} could not be rendered` : 'The export failed'
      await deps.add(id, errorBlock(`${what}: ${out.error}`, true))
      retryStage.set(id, stage)
    } else if (out.state === 'cancelled') retryStage.set(id, stage)
  }

  return {
    session: (id, isPlanApproved, request, audioLive) =>
      createBuildSession({
        ...deps,
        id,
        isPlanApproved,
        request,
        audioLive,
        onGaveUp: (stage) => void retryStage.set(id, stage),
      }),
    final: (id) => render(id, 'final'),
    refreshVoiceover: async (id, alsoFinal) => {
      const request = 'Voiceover refresh: the narration was spoken again to sound more natural.'
      const draft = await runRender(deps, id, 'draft', request, undefined, true)
      if (draft.state !== 'done' || !alsoFinal) return draft
      return runRender(deps, id, 'final')
    },
    hasRetry: (id) => retryStage.has(id),
    retry: async (id, blocks) => {
      const last = blocks.findLast((b) => b.type === 'progress')
      const stage =
        retryStage.get(id) ??
        (last?.type === 'progress' && RETRYABLE.includes(last.state) ? last.stage : undefined)
      if (!stage) return false
      await render(id, stage)
      return true
    },
    cancel: (id) => {
      deps.queue.cancel(id)
      deps.stills?.cancel(id)
    },
    interrupt: async (id, blocks) => {
      if (deps.queue.isBusy(id) || deps.stills?.isBusy(id)) return
      for (const b of blocks)
        if (b.type === 'progress' && LIVE.includes(b.state)) {
          await deps.patch(id, b.id, {
            state: 'interrupted',
            label: 'The app closed during this render.',
          })
          retryStage.set(id, b.stage)
        }
      await deps.versions.cleanAllTemp(id)
    },
  }
}
