import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { basename, join, relative } from 'node:path'
import { VIDEO_TARGETS } from '@shared/design-targets'
import { defineRunner } from '../../types'
import type { JobRunContext, JobRunner } from '../../types'
import type { CreativeHost } from '../../../verify/host'
import { requireModule } from '../../../verify/modules'
import { workDir } from '../../../verify/workspace'
import { buildJoinArgs, concatList, parseProbe, probeArgs } from './join-args'
import type { Probed } from './join-args'
import { VideoJoinPayload } from './join-inputs'
import { missingSegments, segmentRender, segmentRoot } from './segments'

export const VIDEO_JOIN_KIND = 'video.join'

/** The voiceover file (and captions.json) of an audio output version, absolute. */
async function audioOf(ctx: JobRunContext, p: VideoJoinPayload): Promise<string[]> {
  if (!p.audio) return []
  const out = await ctx.outputs.get(p.sessionId, p.audio.outputId)
  const version = out?.versions.find((v) => v.id === p.audio?.versionId)
  if (!out || out.kind !== 'audio' || !version)
    throw new Error('The voiceover to lay over the video was not found.')
  return version.files
    .filter((f, i) => i === 0 || basename(f) === 'captions.json')
    .map((f) => ctx.outputs.absolutePath(p.sessionId, out.id, f))
}

/**
 * `video.join` on the render lane: joins the finished renders of segments 1..N in order with ffmpeg's concat
 * demuxer (stream copy when every segment has the same codecs and settings, else re-encoded to the target
 * canvas), lays one voiceover over the whole length when given, and saves a video output version.
 */
export const createVideoJoinRunner = (host: CreativeHost): JobRunner =>
  defineRunner({
    kind: VIDEO_JOIN_KIND,
    lane: 'render',
    payload: VideoJoinPayload,
    run: async (p, ctx) => {
      const [ffmpeg, ffprobe] = [
        await requireModule(ctx.modulePath, 'ffmpeg'),
        await requireModule(ctx.modulePath, 'ffprobe'),
      ]
      if (!ffmpeg.ok) throw new Error(ffmpeg.error)
      if (!ffprobe.ok) throw new Error(ffprobe.error)
      const root = workDir(ctx.sessionDir, 'video', p.name)
      const missing = missingSegments(root, p.segments, p.stage, existsSync)
      if (missing.length) throw new Error(`${missing.join(' ')} Render them, then join again.`)
      const target = VIDEO_TARGETS[p.target]
      ctx.report({ step: `Checking ${String(p.segments)} segments` })
      const probed: Probed[] = []
      for (let n = 1; n <= p.segments; n += 1) {
        const file = segmentRender(root, n, p.stage)
        const r = await host.run(
          { file: ffprobe.path, args: probeArgs(file) },
          { signal: ctx.signal },
        )
        const info = r.code === 0 ? parseProbe(r.stdout) : undefined
        if (!info)
          throw new Error(`Segment ${String(n)}'s ${p.stage} render is not a readable video.`)
        probed.push(info)
      }
      const total = probed.reduce((n, x) => n + x.seconds, 0)
      if (total > target.maxJoinedSeconds)
        throw new Error(
          `The joined video would last ${String(Math.round(total))} s; ${target.label} allows at most ${String(target.maxJoinedSeconds)} s.`,
        )
      ctx.report({ step: 'Joining the segments', progress: 0.3 })
      const segDir = join(root, 'segments')
      const list = join(segDir, `join-${p.stage}.ffconcat`)
      await mkdir(join(root, 'renders'), { recursive: true })
      await writeFile(
        list,
        concatList(
          Array.from({ length: p.segments }, (_, i) =>
            relative(segDir, segmentRender(root, i + 1, p.stage))
              .split('\\')
              .join('/'),
          ),
        ),
      )
      const [voice, ...extra] = await audioOf(ctx, p)
      const outFile = join(root, 'renders', `joined-${p.stage}.mp4`)
      const args = buildJoinArgs({
        list,
        outFile,
        copy: new Set(probed.map((x) => x.signature)).size === 1,
        audioFile: voice,
        seconds: total,
        segmentsHaveAudio: probed.every((x) => x.hasAudio),
        canvas: target.canvas,
        fps: target.fps,
      })
      const r = await host.run({ file: ffmpeg.path, args }, { signal: ctx.signal })
      if (r.code !== 0)
        throw new Error(
          `ffmpeg could not join the segments: ${r.stderr.trim().split('\n').at(-1) ?? ''}`,
        )
      if (!existsSync(outFile)) throw new Error('ffmpeg finished but wrote no video file.')
      const meta = {
        ...target.canvas,
        seconds: total,
        note: `joined ${p.stage}`,
        source: Array.from({ length: p.segments }, (_, i) =>
          relative(ctx.sessionDir, join(segmentRoot(root, i + 1), 'index.html'))
            .split('\\')
            .join('/'),
        ),
      }
      const files = [outFile, ...extra]
      const output = p.outputId
        ? await ctx.outputs.addVersion(
            { sessionId: p.sessionId, outputId: p.outputId },
            files,
            meta,
          )
        : await ctx.outputs.create({
            sessionId: p.sessionId,
            kind: 'video',
            title: p.title,
            destination: p.target,
            files,
            meta,
          })
      return {
        summary: `Joined ${String(p.segments)} segments into "${p.title}" (${output.current}), ${String(Math.round(total))} s. Check it with video_verify.`,
        handles: [{ outputId: output.id, versionId: output.current }],
      }
    },
  })
