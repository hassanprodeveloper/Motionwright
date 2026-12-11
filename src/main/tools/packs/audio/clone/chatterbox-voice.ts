import { createHash } from 'node:crypto'
import { copyFile, rm, stat } from 'node:fs/promises'
import type { ScriptLine } from '../schemas'
import type { Voice } from '../ports'
import { CloneError } from './port'
import type { CloneVoicePort } from './port'
import { narrate } from './narrate'
import type { NarrateDeps } from './narrate'
import { speakProgress } from './progress'
import { VOICE_ENGINE_SIZE_BYTES, VOICE_ENGINE_VERSION } from './engine-paths'
import type { Run } from './run'

export type ChatterboxVoiceDeps = {
  port: CloneVoicePort
  ffmpeg: () => Promise<string | undefined>
  run: Run
  /** The reference wav of a voice (`pack-<id>` or `own-<id>`), or undefined when that voice is not there any more. */
  reference: (voiceId: string) => Promise<string | undefined>
}

const gigabytes = (bytes: number): string => `${(bytes / 1e9).toFixed(1)} GB`

/** Why the engine cannot speak right now, in words for the agent and the user; undefined when it can. */
export async function engineBlocker(port: CloneVoicePort): Promise<string | undefined> {
  const status = await port.status()
  if (!status.installed)
    return `The voice engine is not installed (${gigabytes(VOICE_ENGINE_SIZE_BYTES)}), so this voice cannot speak. Tell the user to install the voice engine on the Setup page, or to choose a narration recording.`
  return status.healthy
    ? undefined
    : `The voice engine is installed but not working (${status.reason}). Tell the user to repair it on the Setup page.`
}

/** A seed that depends only on the words, so the same part is spoken the same way every time. */
const seedOf = (text: string): number =>
  createHash('sha1').update(text).digest().readUInt32LE(0) % 1_000_000

/**
 * The `Voice` port over Chatterbox (spec 058): speaks the lines of one part in the reference voice, several takes per
 * piece with automatic checks and clean-up, and writes one WAV. Cancelling the signal kills the engine process tree.
 */
export function createChatterboxVoice(deps: ChatterboxVoiceDeps): Voice {
  const narrateDeps: NarrateDeps = { port: deps.port, ffmpeg: deps.ffmpeg, run: deps.run }
  return {
    fingerprint: async (voiceId) => {
      const file = await deps.reference(voiceId)
      const facts = file ? await stat(file).catch(() => undefined) : undefined
      return `${voiceId}|${VOICE_ENGINE_VERSION}|${String(facts?.size ?? 0)}|${String(facts?.mtimeMs ?? 0)}`
    },
    speak: async (r) => {
      const blocked = await engineBlocker(deps.port)
      if (blocked) throw new Error(blocked)
      const reference = await deps.reference(r.voiceId)
      if (!reference)
        throw new Error(
          'That voice is no longer available. Choose a sample voice or one of your own.',
        )
      const lines: ScriptLine[] = r.lines ?? [{ text: r.text }]
      const workDir = `${r.outFile}.work`
      try {
        const done = await narrate(
          {
            lines,
            reference,
            workDir,
            pace: r.speed,
            seed: seedOf(r.text),
            signal: r.signal,
            onProgress: r.onSpeak ? speakProgress(lines, r.onSpeak) : undefined,
          },
          narrateDeps,
        )
        await copyFile(done.file, r.outFile)
        await rm(workDir, { recursive: true, force: true })
        return { file: r.outFile, seconds: done.seconds, sentences: done.sentences }
      } catch (error) {
        // the takes in `workDir` stay, so a retry or a resume only speaks what is missing
        if (error instanceof CloneError)
          throw new Error(error.code === 'Cancelled' ? 'Cancelled.' : error.message, {
            cause: error,
          })
        throw error
      }
    },
  }
}
