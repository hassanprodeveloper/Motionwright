import { cp, mkdir, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { musicIdOf, voiceIdOf } from '@shared/library'
import { prepareNarration, type NarrationInput } from './narration'
import { fitSpeed } from './refresh-fit'
import { readMeta, textFromCaptions, writeMeta } from './refresh-source'
import { remix } from './soundtrack'
import type { AudioDeps } from './tools'
import type { AudioWork } from './work'
import { readWav } from './wav'

export type RefreshAudio =
  | { ok: true; seconds: number; before: number; note: string }
  | { ok: false; skipped: boolean; error: string }

const skip = (error: string): RefreshAudio => ({ ok: false, skipped: true, error })
const fail = (error: string): RefreshAudio => ({ ok: false, skipped: false, error })
const seedOf = (id: string): number => Number.parseInt(id.slice(0, 8), 16)

/**
 * Speaks a video's narration again with the delivery planner and rebuilds its soundtrack and caption files in the
 * working composition (spec 021). The scenes were timed to the old narration, so the new one is fitted to its length.
 * The audio folder is restored if anything fails. Needs the voice module and ffmpeg.
 */
export async function refreshAudio(deps: AudioDeps, work: AudioWork): Promise<RefreshAudio> {
  const settings = await deps.store.readSettings(deps.id)
  if (!settings.voice) return skip('No voiceover.')
  if (voiceIdOf(settings.voice).kind !== 'preset')
    return skip('It uses a narration recording, which is played as it is.')
  const audioDir = join(deps.compositionDir(), 'audio')
  const soundtrack = join(audioDir, 'soundtrack.wav')
  const before = await readFile(soundtrack)
    .then((b) => readWav(b).seconds)
    .catch(() => undefined)
  if (before === undefined) return skip('It has no soundtrack to replace.')

  const meta = await readMeta(deps.compositionDir())
  const captions = await textFromCaptions(deps.compositionDir())
  let input: NarrationInput | undefined = meta ? { lines: meta.lines } : undefined
  let spokenEnd = meta?.narrationSeconds ?? captions?.end
  if (!input && captions) input = { script: captions.text }
  if (!input) {
    const transcriber = await deps.transcriber()
    const heard = transcriber ? await transcriber.transcribe(soundtrack).catch(() => []) : []
    if (heard.length > 0) {
      input = { script: heard.map((w) => w.text).join(' ') }
      spokenEnd = heard.at(-1)?.end
    }
  }
  if (!input) return skip('Its narration text was not saved and could not be recovered.')

  const hadMusic = meta ? meta.mood !== undefined : before - (spokenEnd ?? before - 1) > 2
  const backup = work.path('audio-backup')
  await work.ensure()
  await rm(backup, { recursive: true, force: true })
  await mkdir(audioDir, { recursive: true })
  await cp(audioDir, backup, { recursive: true })
  try {
    const speak = (speed: number) =>
      prepareNarration(
        settings.voice ?? '',
        { ...input, speed },
        {
          library: deps.library,
          voice: deps.voice,
          transcriber: deps.transcriber,
          narrationFile: work.path('narration.wav'),
        },
      )
    const limit = before - 1
    let made = await speak(1)
    if (!made.ok) throw new Error(made.error)
    const pace = fitSpeed(made.narration.seconds, Math.min(spokenEnd ?? limit, limit))
    if (pace !== 1) {
      made = await speak(pace)
      if (!made.ok) throw new Error(made.error)
    }
    if (made.narration.seconds > limit + 0.05)
      throw new Error('The new narration does not fit the length of the video.')
    await work.save({ narration: made.narration })
    if (hadMusic && settings.music) {
      const choice = musicIdOf(settings.music)
      if (choice.kind === 'generated') {
        const { file } = await deps.music.generate({
          seconds: before,
          mood: meta?.mood ?? 'calm',
          seed: seedOf(deps.id),
          outFile: work.path('music.wav'),
        })
        await work.save({ music: { file, seconds: before } })
      } else {
        const entry = await deps.library.get('music', choice.id)
        if (entry)
          await work.save({
            music: { file: deps.library.filePath('music', entry), seconds: entry.seconds },
          })
      }
    }
    const mixed = await remix(deps, work)
    if (typeof mixed !== 'string') throw new Error(mixed.ok ? 'Could not mix.' : mixed.error)
    await writeMeta(deps.compositionDir(), {
      lines: made.narration.sentences.map((s, i) => ({
        text: s.text,
        ...(input?.lines?.[i]?.delivery ? { delivery: input.lines[i]?.delivery } : {}),
        ...(input?.lines?.[i]?.pause ? { pause: input.lines[i]?.pause } : {}),
      })),
      narrationSeconds: made.narration.seconds,
    })
    const seconds = made.narration.seconds
    return {
      ok: true,
      seconds,
      before,
      note: `Narration re-spoken (${seconds.toFixed(1)} s, was about ${(spokenEnd ?? before).toFixed(1)} s).`,
    }
  } catch (error) {
    await rm(audioDir, { recursive: true, force: true })
    await cp(backup, audioDir, { recursive: true })
    return fail(error instanceof Error ? error.message : 'Could not refresh the voiceover.')
  } finally {
    await rm(backup, { recursive: true, force: true })
  }
}
