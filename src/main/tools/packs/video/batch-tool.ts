import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { VIDEO_TARGETS } from '@shared/design-targets'
import type { ToolOutcome } from '@shared/tools/manifest'
import { defineTool } from '../../types'
import type { ToolDefinition } from '../../types'
import { workDir } from '../../../verify/workspace'
import { VideoBatchInput } from './batch-inputs'
import { videoBatch } from './batch-manifest'
import { checkRows, loadsRowScript, rowsFromCsv } from './batch-rows'
import { VIDEO_BATCH_KIND } from './batch-runner'
import { compositionSeconds } from './batch-template'
import { composition } from './tools'

const fail = (error: string, fix: string): ToolOutcome => ({ status: 'error', error, fix })

/** video_batch: checks the template, the table and the limits, then queues one `video.batch` job. */
export const videoBatchTool: ToolDefinition = defineTool({
  manifest: videoBatch,
  input: VideoBatchInput,
  run: async (input, ctx) => {
    const meta = await composition(ctx, input.name)
    if (!meta)
      return fail(
        `work/video/${input.name} has no composition (index.html and composition.json).`,
        'Write the template with video_write first, then run the batch.',
      )
    if ((input.rows === undefined) === (input.csv === undefined))
      return fail('Give either rows or csv, not both and not neither.', 'Pass the table once.')
    let rows
    try {
      rows = checkRows(input.rows ?? rowsFromCsv(input.csv ?? ''))
    } catch (e) {
      return fail(
        e instanceof Error ? e.message : String(e),
        'Fix the table and call video_batch again.',
      )
    }
    const columns = new Set(rows.flatMap((r) => Object.keys(r)))
    if (input.labelColumn && !columns.has(input.labelColumn))
      return fail(
        `labelColumn "${input.labelColumn}" is not a column of the table.`,
        `Use one of: ${[...columns].join(', ')}.`,
      )
    const html = await readFile(
      join(workDir(ctx.sessionDir, 'video', input.name), 'index.html'),
      'utf8',
    )
    if (!loadsRowScript(html))
      return fail(
        'index.html does not load the row data.',
        'Add <script src="row.js"></script> before your own script in index.html (video_write) and read const row = window.__ROW.',
      )
    const target = VIDEO_TARGETS[meta.target]
    const seconds = compositionSeconds(html)
    if (seconds !== undefined && seconds > target.maxSeconds)
      return fail(
        `The template lasts ${String(seconds)} s; ${target.label} allows at most ${String(target.maxSeconds)} s per video.`,
        'Shorten data-duration in the template with video_write.',
      )
    if (input.outputId) {
      const out = await ctx.outputs.get(ctx.session.id, input.outputId)
      if (!out || out.kind !== 'video')
        return fail(
          `${input.outputId} is not a video output of this session.`,
          'Pass the outputId of a video, or leave it out.',
        )
    }
    const label = `Rendering ${String(rows.length)} ${input.stage} videos of ${input.title}`
    const { jobId, position } = await ctx.enqueue({
      sessionId: ctx.session.id,
      lane: 'render',
      kind: VIDEO_BATCH_KIND,
      payload: {
        name: input.name,
        title: input.title,
        rows,
        stage: input.stage,
        ...(input.labelColumn ? { labelColumn: input.labelColumn } : {}),
        ...(input.outputId ? { outputId: input.outputId } : {}),
        sessionId: ctx.session.id,
        target: meta.target,
      },
      label,
      waitedOn: true,
    })
    return {
      status: 'queued',
      summary: `${label} is queued (position ${String(position)}). You will get the result when it is done.`,
      jobId,
      position,
    }
  },
})
