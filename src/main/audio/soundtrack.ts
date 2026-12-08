import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { ToolResult } from '../agent/port'
import { buildCues, captionFiles } from './captions'
import { mixSoundtrack } from './mix'
import type { AudioDeps } from './tools'
import type { AudioWork } from './work'

const fail = (error: string): ToolResult => ({ ok: false, error })
export const sec = (n: number): string => (Math.round(n * 10) / 10).toFixed(1)

/** Mixes the soundtrack from whatever narration and music exist and refreshes the caption files. */
export async function remix(deps: AudioDeps, work: AudioWork): Promise<string | ToolResult> {
  const ffmpeg = await deps.ffmpeg()
  if (!ffmpeg)
    return fail(
      'The render tools are not installed, so audio cannot be mixed. Tell the user to set them up.',
    )
  const state = await work.load()
  const seconds = Math.max(
    state.music?.seconds ?? 0,
    state.narration ? state.narration.seconds + 1 : 0,
  )
  const audioDir = join(deps.compositionDir(), 'audio')
  await mkdir(audioDir, { recursive: true })
  try {
    await mixSoundtrack({
      ffmpeg,
      run: deps.run,
      seconds,
      out: join(audioDir, 'soundtrack.wav'),
      narration: state.narration?.file,
      music: state.music?.file,
    })
  } catch (error) {
    return fail(error instanceof Error ? error.message : 'Could not mix the soundtrack.')
  }
  if ((await deps.store.readSettings(deps.id)).captions && state.narration?.words.length) {
    const files = captionFiles(
      buildCues(state.narration.words, { portrait: await deps.portrait() }),
    )
    await writeFile(join(audioDir, 'captions.json'), files.json)
    await writeFile(join(audioDir, 'captions-data.js'), files.js)
  }
  return `Soundtrack: audio/soundtrack.wav (${sec(seconds)} s). Add one element: <audio src="audio/soundtrack.wav" data-start="0" data-duration="${sec(seconds)}" data-track-index="9" data-volume="1"></audio>. Levels are already set; do not add other audio elements.`
}
