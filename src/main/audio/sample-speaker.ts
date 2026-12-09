import type { ScriptLine } from '@shared/audio'
import { findVoiceSample } from '@shared/voice-samples'
import { isPackInstalled } from '../voices/installed'
import { samplePath } from '../voices/pack'
import { CloneError } from './clone-port'
import type { CloneVoicePort } from './clone-port'
import { speakCloned } from './clone-narration'
import type { CloneNarration, NarrationProgress } from './clone-narration'
import type { Run } from './mix'
import { PostError } from './post'
import { VOICE_ENGINE_SIZE_BYTES } from './voice-engine-paths'
import type { SpeakProgress } from './voice-eta'
import { speakProgress } from './voice-progress'

export type SampleRequest = {
  sampleId: string
  lines: ScriptLine[]
  workDir: string
  seed: number
  pace?: number | undefined
  signal?: AbortSignal | undefined
  /** Plain live labels for the chat, for example "Speaking line 2 of 6 in the Zephyr voice, take 1 of 2". */
  onProgress?: ((label: string) => void) | undefined
  /** A background voiceover (spec 047): keeps finished takes for a retry or a repeated call, and reports numbers. */
  job?: { onSpeak: (p: SpeakProgress) => void } | undefined
}
/** Speaks in the user's own voice, from its stored clip. */
export type OwnRequest = Omit<SampleRequest, 'sampleId'> & { reference: string; name: string }
export type SampleOutcome = { ok: true; spoken: CloneNarration } | { ok: false; error: string }
/** Speaks in a catalogue sample's voice, or says plainly what is missing. */
export type SampleSpeaker = {
  speak: (request: SampleRequest) => Promise<SampleOutcome>
  /** Why a sample voice cannot be spoken right now (pack or engine missing), or undefined when it can. */
  blocker: (sampleId: string) => Promise<string | undefined>
  /** The same for an own voice: it needs the engine but not the voice pack. */
  ownBlocker: () => Promise<string | undefined>
  speakOwn: (request: OwnRequest) => Promise<SampleOutcome>
}
/** What the refresh needs to know before it speaks again. */
export type SpeakBlockers = Pick<SampleSpeaker, 'blocker'> &
  Partial<Pick<SampleSpeaker, 'ownBlocker'>>

type Deps = {
  toolsDir: string
  port: CloneVoicePort
  ffmpeg: () => Promise<string | undefined>
  run: Run
}

const gigabytes = (bytes: number): string => `${(bytes / 1e9).toFixed(1)} GB`

/** One plain line per progress event, for the chat's live activity. */
export function progressLabel(voice: string, e: NarrationProgress): string {
  const at = `line ${String(e.unit)} of ${String(e.units)}`
  if (e.phase === 'speaking')
    return `Speaking ${at} in the ${voice} voice, take ${String(e.take ?? 1)} of ${String(e.takes ?? 1)}`
  return e.phase === 'checking' ? `Choosing the best take of ${at}` : `Cleaning up ${at}`
}

const WARNING = 'This can take several minutes on older computers.'

/** The voice engine and the voice pack behind one call (spec 038): checks both are there, then speaks. */
export function createSampleSpeaker(deps: Deps): SampleSpeaker {
  const engineBlocker = async (): Promise<string | undefined> => {
    const status = await deps.port.status()
    if (!status.installed)
      return `The voice engine is not installed (${gigabytes(VOICE_ENGINE_SIZE_BYTES)}), so this voice cannot speak. Tell the user to install the voice engine on the Setup page, or to choose a narration recording.`
    return status.healthy
      ? undefined
      : `The voice engine is installed but not working (${status.reason}). Tell the user to repair it on the Setup page.`
  }
  const blocker = async (sampleId: string): Promise<string | undefined> => {
    if (!findVoiceSample(sampleId))
      return 'That sample voice is not available any more. Choose another voice.'
    if (!(await isPackInstalled(deps.toolsDir)))
      return 'The voice pack is not installed, so sample voices cannot speak. Tell the user to install the voice pack on the Setup page, or to choose a narration recording.'
    return engineBlocker()
  }
  const run = async (
    r: Omit<SampleRequest, 'sampleId'>,
    reference: string,
    name: string,
  ): Promise<SampleOutcome> => {
    const report = r.job ? speakProgress(r.lines, r.job.onSpeak) : undefined
    r.onProgress?.(`Getting ready to speak in the ${name} voice. ${WARNING}`)
    try {
      const spoken = await speakCloned(
        {
          lines: r.lines,
          voice: { reference },
          workDir: r.workDir,
          seed: r.seed,
          ...(r.pace ? { pace: r.pace } : {}),
          ...(r.signal ? { signal: r.signal } : {}),
          ...(r.job ? { resumable: true } : {}),
          onProgress: (e) => {
            r.onProgress?.(progressLabel(name, e))
            report?.(e)
          },
        },
        { port: deps.port, ffmpeg: deps.ffmpeg, run: deps.run },
      )
      return { ok: true, spoken }
    } catch (error) {
      if (error instanceof CloneError || error instanceof PostError)
        return { ok: false, error: error.message }
      throw error
    }
  }
  return {
    blocker,
    ownBlocker: engineBlocker,
    speak: async (r) => {
      const blocked = await blocker(r.sampleId)
      const reference = samplePath(deps.toolsDir, r.sampleId)
      const sample = findVoiceSample(r.sampleId)
      if (blocked || !reference || !sample) return { ok: false, error: blocked ?? 'No such voice.' }
      return run(r, reference, sample.name)
    },
    speakOwn: async (r) => {
      const blocked = await engineBlocker()
      return blocked ? { ok: false, error: blocked } : run(r, r.reference, r.name)
    },
  }
}
