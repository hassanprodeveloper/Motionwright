import { copyFile, mkdir, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { VIDEO_TARGETS } from '@shared/design-targets'
import type { Output } from '@shared/outputs'
import type { ToolOutcome } from '@shared/tools/manifest'
import type { ToolContext } from '../../types'
import { placeAll, resolveElements } from '../../../verify/place'
import { workDir, writeWorkFiles } from '../../../verify/workspace'
import { remoteRefProblem } from '../../../security/remote-refs'
import type { VideoWriteInput } from './inputs'
import { placeLibs } from './libs'
import { segmentRoot } from './segments'

const badAudio = (why: string): ToolOutcome => ({
  status: 'error',
  error: why,
  fix: 'Pass an audio output handle ({ outputId, versionId }) of a voiceover or music output, or leave audio out.',
})

/** The audio version's main file and its captions.json (absolute), or an error outcome. */
async function audioFiles(
  ctx: ToolContext,
  handle: NonNullable<VideoWriteInput['audio']>,
): Promise<{ ok: true; files: string[] } | { ok: false; outcome: ToolOutcome }> {
  const output: Output | undefined = await ctx.outputs.get(ctx.session.id, handle.outputId)
  if (!output || output.kind !== 'audio') {
    return {
      ok: false,
      outcome: badAudio(`${handle.outputId} is not an audio output of this session.`),
    }
  }
  const version = output.versions.find((v) => v.id === handle.versionId)
  if (!version)
    return { ok: false, outcome: badAudio(`The audio output has no version ${handle.versionId}.`) }
  const rels = [
    version.files[0]!,
    ...version.files.slice(1).filter((f) => basename(f) === 'captions.json'),
  ]
  return {
    ok: true,
    files: rels.map((r) => ctx.outputs.absolutePath(ctx.session.id, output.id, r)),
  }
}

/** video_write: refuses before writing anything, then files, assets, audio and composition.json. */
export async function videoWrite(input: VideoWriteInput, ctx: ToolContext): Promise<ToolOutcome> {
  const elements = await resolveElements(ctx.elements, input.elements)
  if (!elements.ok) return elements.outcome
  const audio = input.audio ? await audioFiles(ctx, input.audio) : { ok: true as const, files: [] }
  if (!audio.ok) return audio.outcome
  const owned = input.files.find((f) => /^libs[\\/]/i.test(f.path))
  if (owned) {
    return {
      status: 'error',
      error: `${owned.path} is in libs/, which holds the pinned libraries placed by the libs input.`,
      fix: 'Pass libs: ["three"] (or lottie, d3, animejs) instead of writing files into libs/.',
    }
  }
  for (const f of input.files) {
    const why = remoteRefProblem(f.path, f.content)
    if (why) {
      return {
        status: 'error',
        error: why,
        fix: 'Remove network calls and remote URLs; only the GSAP script URL is allowed; libraries come from the libs input (libs/<name>.js).',
      }
    }
  }
  const root = segmentRoot(workDir(ctx.sessionDir, 'video', input.name), input.segment)
  const written = await writeWorkFiles(root, input.files)
  if (!written.ok) {
    return {
      status: 'error',
      error: written.error,
      fix: 'Use relative paths inside the work folder, like index.html or css/main.css.',
    }
  }
  const placed = await placeAll(root, elements.items)
  if (!placed.ok)
    return { status: 'error', error: placed.error, fix: 'Check the element and the asset name.' }
  const libLines = await placeLibs(root, input.libs).catch(() => undefined)
  if (!libLines) {
    return {
      status: 'error',
      error: 'The composition libraries could not be copied into the work folder.',
      fix: 'Try video_write again; if it keeps failing, the app install is damaged: ask the user to reinstall.',
    }
  }
  const audioLines: string[] = []
  if (audio.files.length) await mkdir(join(root, 'audio'), { recursive: true })
  for (const file of audio.files) {
    await copyFile(file, join(root, 'audio', basename(file)))
    audioLines.push(`audio/${basename(file)}`)
  }
  const meta = { target: input.target, ...(input.audio ? { audio: input.audio } : {}) }
  await writeFile(join(root, 'composition.json'), JSON.stringify(meta, null, 2))
  const t = VIDEO_TARGETS[input.target]
  const where = input.segment === undefined ? '' : `/segments/${String(input.segment)}`
  const next =
    input.segment === undefined
      ? 'Next: video_render_draft.'
      : `Next: video_render_draft with segment ${String(input.segment)}; when every segment is rendered, video_join.`
  const lines = [
    `Wrote ${written.written.length} file${written.written.length === 1 ? '' : 's'} in work/video/${input.name}${where}: ${written.written.join(', ')}.`,
    placed.lines.length ? `Assets: ${placed.lines.join(', ')}.` : undefined,
    libLines.length ? `Libraries: ${libLines.join(', ')}.` : undefined,
    audioLines.length ? `Audio: ${audioLines.join(', ')}.` : undefined,
    `Canvas ${t.canvas.width}×${t.canvas.height}, at most ${t.maxSeconds} s, ${t.fps} fps. ${next}`,
  ]
  return { status: 'ok', summary: lines.filter(Boolean).join('\n'), handles: [] }
}
