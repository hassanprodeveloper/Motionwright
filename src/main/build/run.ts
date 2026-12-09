import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import type { MessageBlock } from '@shared/blocks'
import type { RenderStage } from '@shared/render'
import type { AudioNames } from '@shared/version'
import type { Checks } from '@shared/checks'
import { presetFor } from '../presets/of-generation'
import type { AudioLive } from '../audio/live'
import type { AudioTools } from '../audio/tools'
import type { GenerationStore } from '../generations/store'
import type { DesignGuard } from '../guard/port'
import type { RenderQueue } from '../render/queue'
import type { StillQueue } from '../still/queue'
import type { VersionStore } from '../versions/store'

export type BuildDeps = {
  generations: GenerationStore
  versions: VersionStore
  queue: RenderQueue
  /** Exports images, sliders and PDF posts (spec 009). Without it only videos can be built. */
  stills?: StillQueue
  /** Checks run before each draft render (spec 007). Without guards nothing is checked. */
  guards?: readonly DesignGuard[]
  /** Adds a block to the chat and saves it. */
  add: (id: string, block: MessageBlock) => Promise<void>
  /** Changes a block and saves the change. */
  patch: (id: string, blockId: string, patch: Record<string, unknown>) => Promise<void>
  /** The audio tools of a generation (spec 008). Without them the audio tools are unavailable. */
  audio?: (id: string, live?: AudioLive) => AudioTools
  /** Display names of the voice and music, saved with each draft version. */
  audioNames?: (id: string) => Promise<AudioNames>
  /** Changes a block on screen only. Used for live progress, which is not worth saving. */
  live: (id: string, blockId: string, patch: Record<string, unknown>) => void
}

export type RunOutcome =
  | { state: 'done'; versionId: string }
  | { state: 'failed'; error: string; blockId: string }
  | { state: 'cancelled' }

/**
 * One render of the generation's composition: progress block, queue, version save, result block.
 * A failed render creates no version and its temporary files are kept; the caller decides what the user sees.
 */
export async function runRender(
  deps: BuildDeps,
  id: string,
  stage: RenderStage,
  /** The user's request that this draft answers; recorded on the version (ADR 0010). */
  request?: string,
  /** What the design guards found before this draft; saved on the version and shown with the result. */
  checks?: Checks,
  /** A voiceover refresh: save as the next version, never replace the latest draft. */
  newVersion?: boolean,
): Promise<RunOutcome> {
  const { generations, versions, queue } = deps
  const blockId = randomUUID()
  const failed = (error: string): RunOutcome => ({ state: 'failed', error, blockId })
  const compositionDir = versions.compositionDir(id)
  if (!existsSync(join(compositionDir, 'index.html')))
    return failed('The composition has no index.html. Write it with write_files first.')
  if (queue.isBusy(id)) return failed('A render is already running for this generation.')

  await deps.add(id, { type: 'progress', id: blockId, stage, state: 'running', fraction: 0 })
  const jobId = randomUUID()
  const outFile = join(versions.tempDir(id, jobId), `${stage}.mp4`)
  const preset = await presetFor(generations, id)
  if (!preset) return failed('This generation does not exist.')
  let lastShown = 0
  const outcome = await queue.run(
    id,
    { compositionDir, outFile, stage, footage: [], fps: preset.fps },
    (u) => {
      if (u.state === 'queued')
        return void deps.live(id, blockId, { state: 'queued', label: 'Queued' })
      if (u.fraction !== undefined && u.fraction - lastShown < 0.01 && u.fraction < 1) return
      lastShown = u.fraction ?? lastShown
      deps.live(id, blockId, { state: 'running', fraction: u.fraction, label: u.stage })
    },
  )

  if (outcome.state === 'cancelled') {
    await versions.cleanTemp(id, jobId)
    await deps.patch(id, blockId, { state: 'cancelled', label: '' })
    return outcome
  }
  if (outcome.state === 'failed') return failed(outcome.error)

  try {
    const version =
      stage === 'draft'
        ? await versions.saveDraft({
            generationId: id,
            rendered: outcome.outFile,
            settings: await generations.readSettings(id),
            brief: await generations.readBrief(id),
            request,
            checks,
            audioNames: await deps.audioNames?.(id),
            newVersion,
          })
        : await versions.saveFinal({ generationId: id, rendered: outcome.outFile })
    await versions.cleanTemp(id, jobId)
    // Stems and narration clips are only needed until the video is final; the soundtrack stays in the composition.
    if (stage === 'final') await deps.audio?.(id).cleanup()
    await deps.patch(id, blockId, { state: 'done', fraction: 1, label: '' })
    const { canvas } = preset
    await deps.add(id, {
      type: 'result',
      id: randomUUID(),
      stage,
      versionId: version.id,
      media: 'video',
      file: stage === 'draft' ? version.draftFile : (version.outputFile ?? version.draftFile),
      ...canvas,
      ...(version.checks ? { checks: version.checks } : {}),
    })
    return { state: 'done', versionId: version.id }
  } catch (error) {
    return failed(`Saving the video failed: ${String(error)}`)
  }
}
