import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { agentTools } from '@shared/agent-tools'
import type { Mood } from '@shared/audio'
import { musicIdOf, voiceIdOf } from '@shared/library'
import type { GenerationStore } from '../generations/store'
import type { LibraryStore } from '../library/store'
import type { ToolHost, ToolResult } from '../agent/port'
import type { Run } from './mix'
import type { Music } from './music-port'
import { prepareNarration, type NarrationInput } from './narration'
import { narrationDeps, spokenLines } from './narration-deps'
import type { SampleSpeaker } from './sample-speaker'
import { refreshAudio, type RefreshAudio } from './refresh'
import { writeMeta } from './refresh-source'
import type { Transcriber } from './transcriber-port'
import type { VoiceJobs, VoiceRun } from './voice-jobs'
import { remix, sec } from './soundtrack'
import { createAudioWork } from './work'

export type AudioDeps = {
  id: string
  store: Pick<GenerationStore, 'readSettings' | 'folder'>
  compositionDir: () => string
  library: LibraryStore
  transcriber: () => Promise<Transcriber | undefined>
  music: Music
  ffmpeg: () => Promise<string | undefined>
  run: Run
  portrait: () => Promise<boolean>
  /** Speaks sample voices (spec 038); without it a sample voice gets a plain tool error. */
  sample?: SampleSpeaker | undefined
  /** The chat turn's signal: cancelling the turn stops speaking and removes its files (not used by a background job). */
  signal?: AbortSignal | undefined
  /** Live activity label while a long tool works. */
  onProgress?: ((label: string) => void) | undefined
  /** Background voiceover jobs (spec 047). Without it make_voiceover runs to the end before it returns. */
  jobs?: VoiceJobs
}

export type AudioTools = Pick<ToolHost, 'call'> & {
  cleanup: () => Promise<void>
  /** Speaks the existing narration again with the delivery planner and rebuilds the soundtrack (spec 021). */
  refresh: () => Promise<RefreshAudio>
}

const ok = (message: string): ToolResult => ({ ok: true, message })
const fail = (error: string): ToolResult => ({ ok: false, error })
const seedOf = (id: string): number => Number.parseInt(id.slice(0, 8), 16)

/** The agent's two audio tools (spec 008). Callers have already checked the plan is approved and the kind is video. */
export function createAudioTools(deps: AudioDeps): AudioTools {
  const work = createAudioWork(join(deps.store.folder(deps.id), 'audio-work'))

  async function makeVoiceover(
    input: NarrationInput,
    o?: Parameters<VoiceRun>[0],
  ): Promise<ToolResult & { seconds?: number }> {
    const { voice: setting, removedVoice } = await deps.store.readSettings(deps.id)
    if (!setting && removedVoice)
      return fail(
        'The voice chosen before is no longer available (the old preset voices were removed). Ask the user to choose a sample voice or a narration recording, set it with update_settings, then call this again.',
      )
    if (!setting)
      return fail(
        'No voice is set. Ask the user to choose a voice (or open the voices panel), set it with update_settings, then call this again.',
      )
    await work.ensure()
    const live = o && { signal: o.signal, onSpeak: o.onProgress }
    const made = await prepareNarration(setting, input, narrationDeps(deps, work, live))
    if (!made.ok) return fail(made.error)
    o?.onFinishing()
    await work.save({ narration: made.narration })
    const musicUsed = (await work.load()).music?.file
    let mixed = await remix(deps, work)
    // make_music may have saved music while this ran in the background: mix again so it is not left out
    if (typeof mixed === 'string' && (await work.load()).music?.file !== musicUsed)
      mixed = await remix(deps, work)
    if (typeof mixed !== 'string') return mixed
    await writeMeta(deps.compositionDir(), {
      lines: input.lines ?? made.narration.sentences.map((s) => ({ text: s.text })),
      narrationSeconds: made.narration.seconds,
    })
    const times = made.narration.sentences.map((s) => `${sec(s.start)}-${sec(s.end)} s: ${s.text}`)
    const captions = (await deps.store.readSettings(deps.id)).captions
      ? ' Captions are ready in audio/captions-data.js (window.CAPTIONS = [{start, end, lines}]); you only style and show them.'
      : ''
    return {
      ...ok(
        [
          `Spoken length: ${sec(made.narration.seconds)} s. Pace your scenes to these sentence times:`,
          ...times,
          ...(made.transcript ? [`Transcript of the recording: ${made.transcript}`] : []),
          mixed + captions,
        ].join('\n'),
      ),
      seconds: made.narration.seconds,
    }
  }

  /** make_voiceover: queues a background job and returns at once (spec 047). */
  async function voiceover(input: NarrationInput): Promise<ToolResult> {
    if (!deps.jobs) return makeVoiceover(input)
    const { voice: setting } = await deps.store.readSettings(deps.id)
    if (!setting) return makeVoiceover(input) // explains what is missing
    let lines = 1
    const choice = voiceIdOf(setting)
    if (choice.kind === 'sample' || choice.kind === 'own') {
      // say at once, as a plain tool error, what is missing, instead of failing in the background
      const blocked =
        choice.kind === 'sample'
          ? await deps.sample?.blocker(choice.id)
          : await deps.sample?.ownBlocker()
      if (blocked) return fail(blocked)
      try {
        lines = spokenLines(input).length
      } catch (error) {
        return fail(error instanceof Error ? error.message : 'The script has no words to speak.')
      }
    }
    const { ahead } = await deps.jobs.start(deps.id, { total: lines }, async (o) => {
      const r = await makeVoiceover(input, o)
      if (!r.ok) throw new Error(r.error)
      return { text: r.message, seconds: r.seconds ?? 0 }
    })
    return ok(
      [
        `Voiceover queued: ${lines} line${lines === 1 ? '' : 's'}. It is made in the background, one line at a time, so this call does not wait and cannot time out.${ahead > 0 ? ' Another voiceover is ahead of it; this one starts when that finishes.' : ''}`,
        'The app will message you with the spoken length and the sentence times when it is done: then time the scenes to them, set the length to the soundtrack length and render. Meanwhile keep building the scenes from the script (about 2.5 words per second). Do not call make_voiceover again for the same script.',
        'The user sees live progress. If they ask, or your reply ends first, say plainly that the voiceover is still being made in the background, that it takes longer on a slower computer, and that the video will be ready when it finishes. Never report this as a failure or a timeout.',
      ].join('\n'),
    )
  }

  async function music(seconds: number, mood: Mood): Promise<ToolResult> {
    const setting = (await deps.store.readSettings(deps.id)).music
    if (!setting)
      return fail(
        'No music is chosen. Ask the user whether they want music, set it with update_settings (generated, or a track), then call this again.',
      )
    const voicePending = deps.jobs?.isActive(deps.id) ?? false
    const voiced = (await deps.store.readSettings(deps.id)).voice
    const hadSoundtrack = existsSync(join(deps.compositionDir(), 'audio', 'soundtrack.wav'))
    if (!voicePending && voiced && hadSoundtrack && !(await work.load()).narration)
      return fail(
        'The narration of the existing soundtrack is gone, so mixing music alone would remove it. Call make_voiceover first, then make_music.',
      )
    await work.ensure()
    const choice = musicIdOf(setting)
    if (choice.kind === 'generated') {
      const { file } = await deps.music.generate({
        seconds,
        mood,
        seed: seedOf(deps.id),
        outFile: work.path('music.wav'),
      })
      await work.save({ music: { file, seconds } })
    } else {
      const entry = await deps.library.get('music', choice.id)
      if (!entry)
        return fail('That track is no longer in the library. Ask the user to pick another.')
      await work.save({
        music: { file: deps.library.filePath('music', entry), seconds: entry.seconds },
      })
    }
    if (deps.jobs?.isActive(deps.id)) {
      await writeMeta(deps.compositionDir(), { mood })
      return ok(
        'Music is ready. The voiceover is still being made in the background, so the soundtrack is mixed when it finishes; the app then messages you with the soundtrack length and sentence times.',
      )
    }
    const mixed = await remix(deps, work)
    if (typeof mixed === 'string') await writeMeta(deps.compositionDir(), { mood })
    return typeof mixed === 'string' ? ok(mixed) : mixed
  }

  return {
    call: async (name, raw) => {
      if (name === 'make_voiceover') {
        const parsed = agentTools.make_voiceover.safeParse(raw)
        return parsed.success && (parsed.data.lines || parsed.data.script)
          ? voiceover(parsed.data)
          : fail('make_voiceover needs lines (or a script) with something to say.')
      }
      if (name === 'make_music') {
        const parsed = agentTools.make_music.safeParse(raw)
        return parsed.success
          ? music(parsed.data.seconds, parsed.data.mood)
          : fail('make_music needs seconds between 3 and 600.')
      }
      return fail(`Unknown audio tool: ${name}`)
    },
    cleanup: () => work.clean(),
    refresh: () => refreshAudio(deps, work),
  }
}
