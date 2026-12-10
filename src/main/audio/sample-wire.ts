import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { app } from 'electron'
import { createRun } from '../claude/probe'
import { createStateStore } from '../modules/state'
import { createChatterbox } from './chatterbox'
import chatterboxScript from './sidecar/chatterbox.py?raw'
import { createSampleSpeaker } from './sample-speaker'
import type { SampleSpeaker } from './sample-speaker'
import { VOICE_ENGINE_ID, enginePaths } from './voice-engine-paths'

/** Runs ffmpeg for the clean-up of each spoken line (ADR 0015). */
export const runTool = (file: string, args: string[]): Promise<void> =>
  new Promise((resolve, reject) =>
    execFile(file, args, { timeout: 180_000, windowsHide: true }, (error) =>
      error ? reject(error) : resolve(),
    ),
  )

/** The ffmpeg the Setup page installed, or undefined. */
export const installedFfmpeg = async (toolsDir: string): Promise<string | undefined> => {
  const entry = (await createStateStore(toolsDir).load()).installed['ffmpeg']
  return entry && existsSync(entry.binPath) ? entry.binPath : undefined
}

/**
 * The sample-voice speaker over the voice engine the Setup page installed (ADR 0017). `status()` is what the tool,
 * Setup's health check and Storage read; nothing is assumed installed.
 */
export function createRealSample(): SampleSpeaker {
  const toolsDir = join(app.getPath('userData'), 'tools')
  const state = createStateStore(toolsDir)
  const script = join(toolsDir, VOICE_ENGINE_ID, 'chatterbox.py')
  const port = createChatterbox({
    script,
    run: createRun(180_000),
    engine: async () => {
      const entry = (await state.load()).installed[VOICE_ENGINE_ID]
      const paths = entry ? enginePaths(join(toolsDir, VOICE_ENGINE_ID, entry.version)) : undefined
      if (!paths) return undefined
      await mkdir(dirname(script), { recursive: true })
      await writeFile(script, chatterboxScript) // our own code, rewritten so the app and the script never drift apart
      return paths
    },
  })
  return createSampleSpeaker({
    toolsDir,
    port,
    ffmpeg: () => installedFfmpeg(toolsDir),
    run: runTool,
  })
}
