import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { defineRunner } from '../../types'
import type { JobRunContext, JobRunner } from '../../types'
import type { CreativeHost } from '../../../verify/host'
import { requireModule } from '../../../verify/modules'
import { buildBrollArgs, parseFootage, probeFootageArgs } from './broll-args'
import type { Footage } from './broll-args'
import { VideoBrollPayload } from './broll-inputs'
import { footagePath } from './broll-source'
import { normalizePlacements } from './broll-timing'

export const VIDEO_BROLL_KIND = 'video.broll'

async function probe(
  host: CreativeHost,
  ffprobe: string,
  file: string,
  what: string,
  ctx: JobRunContext,
): Promise<Footage> {
  const r = await host.run({ file: ffprobe, args: probeFootageArgs(file) }, { signal: ctx.signal })
  const info = r.code === 0 ? parseFootage(r.stdout) : undefined
  if (!info) throw new Error(`The ${what} is not a readable video.`)
  return info
}

/**
 * `video.broll` on the render lane: probes the footage and the graphics video, makes the placements playable
 * (min hold, no overlap, closed gaps), composites with ffmpeg overlay filters (enable windows), keeps the
 * footage's sound and saves a video output version. The footage itself is never cut.
 */
export const createVideoBrollRunner = (host: CreativeHost): JobRunner =>
  defineRunner({
    kind: VIDEO_BROLL_KIND,
    lane: 'render',
    payload: VideoBrollPayload,
    run: async (p, ctx) => {
      const ffmpeg = await requireModule(ctx.modulePath, 'ffmpeg')
      const ffprobe = await requireModule(ctx.modulePath, 'ffprobe')
      if (!ffmpeg.ok) throw new Error(ffmpeg.error)
      if (!ffprobe.ok) throw new Error(ffprobe.error)
      ctx.report({ step: 'Checking the footage' })
      const source = await footagePath(ctx, p.sessionId, p.source)
      const overlay = await footagePath(ctx, p.sessionId, p.overlay)
      const footage = await probe(host, ffprobe.path, source, 'footage', ctx)
      const layer = await probe(host, ffprobe.path, overlay, 'graphics video', ctx)
      const { placements, warnings } = normalizePlacements(p.placements, footage.seconds)
      if (!placements.length)
        throw new Error(
          `No graphic fits the footage (${String(Math.round(footage.seconds))} s). ${warnings.join(' ')}`,
        )
      const short = Math.max(...placements.map((x) => x.end)) - layer.seconds
      if (short > 0.5)
        warnings.push(
          `The graphics video is ${String(Math.round(layer.seconds))} s, shorter than the last placement: render it as long as the footage.`,
        )
      ctx.report({ step: 'Laying the graphics over the footage', progress: 0.3 })
      const dir = join(ctx.sessionDir, 'tmp', randomUUID())
      await mkdir(dir, { recursive: true })
      const outFile = join(dir, 'broll.mp4')
      const args = buildBrollArgs({
        source,
        overlay,
        outFile,
        width: footage.width,
        height: footage.height,
        seconds: footage.seconds,
        placements,
        audioCodec: footage.audioCodec,
      })
      const r = await host.run({ file: ffmpeg.path, args }, { signal: ctx.signal })
      if (r.code !== 0)
        throw new Error(
          `ffmpeg could not add the graphics: ${r.stderr.trim().split('\n').at(-1) ?? ''}`,
        )
      if (!existsSync(outFile)) throw new Error('ffmpeg finished but wrote no video file.')
      const meta = {
        width: footage.width,
        height: footage.height,
        seconds: footage.seconds,
        note: `b-roll, ${String(placements.length)} graphics`,
      }
      const output = p.outputId
        ? await ctx.outputs.addVersion(
            { sessionId: p.sessionId, outputId: p.outputId },
            [outFile],
            meta,
          )
        : await ctx.outputs.create({
            sessionId: p.sessionId,
            kind: 'video',
            title: p.title,
            files: [outFile],
            meta,
          })
      const note = warnings.length ? `\nNotes: ${warnings.join(' ')}` : ''
      return {
        summary: `Added ${String(placements.length)} graphics to "${p.title}" (${output.current}), ${String(Math.round(footage.seconds))} s, original sound kept. Check it with video_verify.${note}`,
        handles: [{ outputId: output.id, versionId: output.current }],
      }
    },
  })
