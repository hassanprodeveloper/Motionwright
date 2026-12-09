import { randomUUID } from 'node:crypto'
import { presetFor } from '../presets/of-generation'
import type { Checks } from '@shared/checks'
import type { Kind } from '@shared/generation'
import type { StillKind } from '@shared/still'
import type { BuildDeps, RunOutcome } from './run'

const unit = (kind: StillKind): string => (kind === 'slider' ? 'slide' : 'page')

/** "Exporting slide 3 of 8", "Exporting page 2 of 5", or "Exporting image". */
export function stillLabel(kind: StillKind, index?: number, total?: number): string {
  if (kind === 'image' || index === undefined || total === undefined) return 'Exporting image'
  return `Exporting ${unit(kind)} ${index} of ${total}`
}

/**
 * One export of an image, slider or PDF post (spec 009): progress block, still queue, a straight-to-final version,
 * result block. A failed export creates no version; the caller decides what the user sees.
 */
export async function runStill(
  deps: BuildDeps,
  id: string,
  kind: Exclude<Kind, 'video'>,
  request?: string,
  checks?: Checks,
): Promise<RunOutcome> {
  const { generations, versions, stills } = deps
  const blockId = randomUUID()
  const failed = (error: string): RunOutcome => ({ state: 'failed', error, blockId })
  if (!stills) return failed('Image export is not available.')
  if (stills.isBusy(id)) return failed('An export is already running for this generation.')

  const settings = await generations.readSettings(id)
  const preset = await presetFor(generations, id)
  if (!preset) return failed('This generation does not exist.')
  const { canvas } = preset
  await deps.add(id, {
    type: 'progress',
    id: blockId,
    stage: 'final',
    state: 'running',
    fraction: 0,
    media: kind,
  })
  const jobId = randomUUID()
  const outDir = versions.tempDir(id, jobId)
  const outcome = await stills.run(
    id,
    {
      kind,
      compositionDir: versions.compositionDir(id),
      canvas,
      maxCount: preset.count?.appMax ?? 1,
      outDir,
    },
    (u) => {
      if (u.state === 'queued')
        return void deps.live(id, blockId, { state: 'queued', label: 'Queued' })
      const fraction = u.index && u.total ? (u.index - 1) / u.total : 0
      deps.live(id, blockId, {
        state: 'running',
        fraction,
        label: stillLabel(kind, u.index, u.total),
      })
    },
  )
  if (outcome.state === 'cancelled') {
    await versions.cleanTemp(id, jobId)
    await deps.patch(id, blockId, { state: 'cancelled', label: '' })
    return outcome
  }
  if (outcome.state === 'failed') return failed(outcome.error)

  try {
    const version = await versions.saveStill({
      generationId: id,
      outDir,
      media: kind,
      files: outcome.files,
      output: outcome.output,
      settings,
      brief: await generations.readBrief(id),
      request,
      checks,
    })
    await versions.cleanTemp(id, jobId)
    await deps.patch(id, blockId, { state: 'done', fraction: 1, label: '' })
    await deps.add(id, {
      type: 'result',
      id: randomUUID(),
      stage: 'final',
      versionId: version.id,
      file: version.draftFile,
      media: kind,
      files: version.outputFiles,
      ...canvas,
      ...(version.checks ? { checks: version.checks } : {}),
    })
    return { state: 'done', versionId: version.id }
  } catch (error) {
    return failed(`Saving the export failed: ${String(error)}`)
  }
}
