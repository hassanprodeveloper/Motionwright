import { execFile } from 'node:child_process'
import { access, mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { ownVoiceId } from '@shared/voices'
import { createRun } from '../../../../claude/probe'
import { OWN_VOICES_DIR } from '../../../../voices/own-store'
import { samplePath } from '../../../../voices/pack'
import chatterboxScript from '../../../../audio/sidecar/chatterbox.py?raw'
import { createChatterbox } from '../clone/chatterbox'
import { createChatterboxVoice } from '../clone/chatterbox-voice'
import { enginePaths, VOICE_ENGINE_ID, VOICE_ENGINE_VERSION } from '../clone/engine-paths'
import type { CloneVoicePort } from '../clone/port'
import type { Run } from '../clone/run'
import type { Voice } from '../ports'

const PACK_PREFIX = 'pack-'

const exists = (file: string): Promise<boolean> =>
  access(file).then(
    () => true,
    () => false,
  )

/** Runs ffmpeg for the clean-up of each spoken line (ADR 0015). */
export const runTool: Run = (file, args) =>
  new Promise((resolve, reject) =>
    execFile(file, args, { timeout: 180_000, windowsHide: true }, (error) =>
      error ? reject(error) : resolve(undefined),
    ),
  )

export type LiveVoiceOptions = {
  /** Installed program of a module, or undefined (the module service's `pathOf`). */
  modulePath: (id: string) => Promise<string | undefined>
  /** `<userData>`: the engine lives in `<root>/tools/voice-engine`, the pack in `<root>/tools/voice-pack`. */
  root: string
  /** `<userData>/data`: own voices are `<dataDir>/own-voices/<id>.wav`. */
  dataDir: string
  /** Replaces the real engine in tests. */
  port?: CloneVoicePort
  run?: Run
}

/** The reference wav of `pack-<id>` (a sample in the installed voice pack) or `own-<id>` (the user's voice). */
export const createReferences =
  (o: Pick<LiveVoiceOptions, 'root' | 'dataDir'>) =>
  async (voiceId: string): Promise<string | undefined> => {
    const own = ownVoiceId(voiceId)
    const file =
      own !== undefined
        ? join(o.dataDir, OWN_VOICES_DIR, `${own}.wav`)
        : voiceId.startsWith(PACK_PREFIX)
          ? samplePath(join(o.root, 'tools'), voiceId.slice(PACK_PREFIX.length))
          : undefined
    return file && (await exists(file)) ? file : undefined
  }

/** The engine port over the voice-engine module the Setup page installed (ADR 0017); nothing is assumed installed. */
export function createLivePort(o: LiveVoiceOptions): CloneVoicePort {
  const toolsDir = join(o.root, 'tools')
  const script = join(toolsDir, VOICE_ENGINE_ID, 'chatterbox.py')
  return createChatterbox({
    script,
    run: createRun(180_000),
    engine: async () => {
      if (!(await o.modulePath(VOICE_ENGINE_ID))) return undefined
      await mkdir(dirname(script), { recursive: true })
      await writeFile(script, chatterboxScript) // our own code, rewritten so the app and the script never drift apart
      return enginePaths(join(toolsDir, VOICE_ENGINE_ID, VOICE_ENGINE_VERSION))
    },
  })
}

/** The `Voice` port the voiceover runner speaks through: Chatterbox with takes, checks and clean-up (spec 058). */
export function createLiveVoice(o: LiveVoiceOptions): Voice {
  return createChatterboxVoice({
    port: o.port ?? createLivePort(o),
    ffmpeg: () => o.modulePath('ffmpeg'),
    run: o.run ?? runTool,
    reference: createReferences(o),
  })
}
