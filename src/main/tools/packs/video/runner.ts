import { existsSync } from 'node:fs'
import { mkdir, readFile, readdir } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { VIDEO_TARGETS } from '@shared/design-targets'
import { defineRunner } from '../../types'
import type { JobRunContext, JobRunner } from '../../types'
import type { CreativeHost } from '../../../verify/host'
import { hyperframesTools } from '../../../verify/modules'
import { workDir } from '../../../verify/workspace'
import { CompositionMeta, VideoRenderPayload } from './inputs'
import { segmentRoot } from './segments'
import {
  alphaFileName,
  buildRenderArgs,
  failureMessage,
  parseProgressLine,
  renderEnv,
} from './render-args'

export const VIDEO_RENDER_KIND = 'video.render'
const SOURCE = /\.(html|css|js|mjs|svg|json)$/i
const NOT_SOURCE = new Set(['renders', 'audio', 'assets', 'libs', 'segments', 'composition.json'])

/** Composition files relative to the session folder, index.html first (the version `source`). */
async function sourcesOf(sessionDir: string, root: string): Promise<string[]> {
  const entries = await readdir(root, { recursive: true, withFileTypes: true })
  const files = entries
    .filter((e) => e.isFile() && SOURCE.test(e.name))
    .map((e) => relative(root, join(e.parentPath, e.name)).split('\\').join('/'))
    .filter((f) => !NOT_SOURCE.has(f.split('/')[0]!))
    .sort((a, b) => (a === 'index.html' ? -1 : b === 'index.html' ? 1 : a.localeCompare(b)))
  return files.map((f) => relative(sessionDir, join(root, f)).split('\\').join('/'))
}

async function captionsOf(root: string): Promise<string[]> {
  const meta = await readFile(join(root, 'composition.json'), 'utf8').then(
    (t) => CompositionMeta.safeParse(JSON.parse(t)),
    () => undefined,
  )
  const captions = join(root, 'audio', 'captions.json')
  return meta?.success && meta.data.audio && existsSync(captions) ? [captions] : []
}

const secondsOf = async (root: string): Promise<number | undefined> => {
  const html = await readFile(join(root, 'index.html'), 'utf8').catch(() => '')
  const n = Number(
    /data-composition-id[^>]*?data-duration="([\d.]+)"|data-duration="([\d.]+)"[^>]*?data-composition-id/
      .exec(html)
      ?.slice(1)
      .find(Boolean),
  )
  return Number.isFinite(n) && n > 0 ? n : undefined
}

async function render(host: CreativeHost, p: VideoRenderPayload, ctx: JobRunContext) {
  const found = await hyperframesTools(ctx.modulePath)
  if (!found.ok) throw new Error(found.error)
  const target = VIDEO_TARGETS[p.target]
  const root = segmentRoot(workDir(ctx.sessionDir, 'video', p.name), p.segment)
  const outFile = join(root, 'renders', alphaFileName(p.stage, p.alpha))
  await mkdir(join(root, 'renders'), { recursive: true })
  const args = [
    found.tools.script,
    ...buildRenderArgs({
      compositionDir: root,
      outFile,
      stage: p.stage,
      fps: target.fps,
      alpha: p.alpha,
    }),
  ]
  const onLine = (line: string): void => {
    const progress = parseProgressLine(line)
    if (progress) ctx.report({ step: progress.stage, progress: progress.fraction })
  }
  const r = await host.run(
    { file: process.execPath, args, env: renderEnv(found.tools) },
    { signal: ctx.signal, onLine },
  )
  if (r.code !== 0) throw new Error(failureMessage(r.stderr, r.stdout, root))
  if (!existsSync(outFile)) throw new Error('The renderer finished but wrote no video file.')
  return { outFile, root, target }
}

/** `video.render` on the render lane: HyperFrames to `<work>/renders/<stage>.mp4`, then an output version. */
export const createVideoRenderRunner = (host: CreativeHost): JobRunner =>
  defineRunner({
    kind: VIDEO_RENDER_KIND,
    lane: 'render',
    payload: VideoRenderPayload,
    run: async (p, ctx) => {
      const { outFile, root, target } = await render(host, p, ctx)
      const files = [outFile, ...(await captionsOf(root))]
      const seconds = await secondsOf(root)
      const meta = {
        ...target.canvas,
        ...(seconds ? { seconds } : {}),
        note: p.alpha ? `${p.stage} (transparent ${p.alpha})` : p.stage,
        source: await sourcesOf(ctx.sessionDir, root),
      }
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
        summary: `Rendered the ${p.alpha ? 'transparent ' : ''}${p.stage} of "${p.title}" (${output.current}). Check it with video_verify.`,
        handles: [{ outputId: output.id, versionId: output.current }],
      }
    },
  })
