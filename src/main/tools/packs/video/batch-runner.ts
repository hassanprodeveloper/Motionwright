import { mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join, relative } from 'node:path'
import { VIDEO_TARGETS } from '@shared/design-targets'
import type { OutputVersion } from '@shared/outputs'
import { defineRunner } from '../../types'
import type { JobRunContext, JobRunner } from '../../types'
import { JobPaused } from '../../job-paused'
import type { CreativeHost } from '../../../verify/host'
import { hyperframesTools } from '../../../verify/modules'
import { workDir } from '../../../verify/workspace'
import { VideoBatchPayload } from './batch-inputs'
import { rowLabel } from './batch-rows'
import { compositionSeconds, existingRender, prepareRow } from './batch-template'
import { buildRenderArgs, failureMessage, parseProgressLine, renderEnv } from './render-args'
import { readFile } from 'node:fs/promises'

export const VIDEO_BATCH_KIND = 'video.batch'

type Done = { label: string; file: string; dir: string }

/**
 * `video.batch` on the render lane: renders every row into `<work>/batch/<n>/renders/<stage>.mp4` (rows already
 * rendered are skipped on a retry), then saves ONE video output with one version per finished row. A row that
 * fails is named in the summary; the job fails only when no row rendered.
 */
export const createVideoBatchRunner = (host: CreativeHost): JobRunner =>
  defineRunner({
    kind: VIDEO_BATCH_KIND,
    lane: 'render',
    resumable: true,
    payload: VideoBatchPayload,
    run: async (p, ctx) => {
      const found = await hyperframesTools(ctx.modulePath)
      if (!found.ok) throw new Error(found.error)
      const target = VIDEO_TARGETS[p.target]
      const root = workDir(ctx.sessionDir, 'video', p.name)
      const done: Done[] = []
      const failed: string[] = []
      const total = p.rows.length
      for (const [i, row] of p.rows.entries()) {
        if (ctx.signal.aborted) throw new Error('The batch was cancelled.')
        if (ctx.pauseRequested?.()) throw new JobPaused()
        const label = rowLabel(row, i, p.labelColumn)
        ctx.report({ step: `Rendering ${String(i + 1)} of ${String(total)}`, progress: i / total })
        const kept = await existingRender(root, i, row, p.stage)
        if (kept) {
          done.push({ label, file: kept, dir: join(kept, '..', '..') })
          continue
        }
        try {
          done.push({ label, ...(await renderRow(host, p, ctx, root, i, target.fps)) })
        } catch (e) {
          if (ctx.signal.aborted) throw new Error('The batch was cancelled.', { cause: e })
          failed.push(`${label}: ${e instanceof Error ? e.message.split('\n')[0] : String(e)}`)
        }
      }
      if (done.length === 0) throw new Error(`No row rendered. ${failed.join('; ')}`)
      return save(p, ctx, done, failed, target.canvas)
    },
  })

async function renderRow(
  host: CreativeHost,
  p: VideoBatchPayload,
  ctx: JobRunContext,
  root: string,
  index: number,
  fps: number,
): Promise<{ file: string; dir: string }> {
  const found = await hyperframesTools(ctx.modulePath)
  if (!found.ok) throw new Error(found.error)
  const dir = await prepareRow(root, index, p.rows[index]!)
  const file = join(dir, 'renders', `${p.stage}.mp4`)
  await mkdir(join(dir, 'renders'), { recursive: true })
  const args = [
    found.tools.script,
    ...buildRenderArgs({ compositionDir: dir, outFile: file, stage: p.stage, fps }),
  ]
  const onLine = (line: string): void => {
    const progress = parseProgressLine(line)
    if (progress) ctx.report({ step: progress.stage })
  }
  const r = await host.run(
    { file: process.execPath, args, env: renderEnv(found.tools) },
    { signal: ctx.signal, onLine },
  )
  if (r.code !== 0) throw new Error(failureMessage(r.stderr, r.stdout, dir))
  if (!existsSync(file)) throw new Error('The renderer finished but wrote no video file.')
  return { file, dir }
}

async function save(
  p: VideoBatchPayload,
  ctx: JobRunContext,
  done: Done[],
  failed: string[],
  canvas: { width: number; height: number },
) {
  const seconds = compositionSeconds(
    await readFile(join(workDir(ctx.sessionDir, 'video', p.name), 'index.html'), 'utf8'),
  )
  const meta = (d: Done): Partial<OutputVersion> => ({
    ...canvas,
    ...(seconds ? { seconds } : {}),
    note: `${p.stage}: ${d.label}`.slice(0, 200),
    source: [relative(ctx.sessionDir, join(d.dir, 'index.html')).split('\\').join('/')],
  })
  const handles: { outputId: string; versionId: string }[] = []
  let outputId = p.outputId
  for (const d of done) {
    const ref = outputId
      ? await ctx.outputs.addVersion({ sessionId: p.sessionId, outputId }, [d.file], meta(d))
      : await ctx.outputs.create({
          sessionId: p.sessionId,
          kind: 'video',
          title: p.title,
          destination: p.target,
          files: [d.file],
          meta: meta(d),
        })
    outputId = ref.id
    handles.push({ outputId: ref.id, versionId: ref.current })
  }
  const list = done.map((d, i) => `${handles[i]!.versionId} ${d.label}`).join(', ')
  const miss = failed.length ? ` ${String(failed.length)} failed: ${failed.join('; ')}.` : ''
  return {
    summary: `Rendered ${String(done.length)} of ${String(p.rows.length)} ${p.stage} videos of "${p.title}" as one output (${list}).${miss}`,
    handles,
  }
}
