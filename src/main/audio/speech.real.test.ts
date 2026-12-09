import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { homedir } from 'node:os'
import { describe, vi } from 'vitest'

vi.setConfig({ testTimeout: 180_000 })
import { runTranscriberContract } from './contract-speech'
import { createWhisperTranscriber, execWithInput } from './sidecar'

/**
 * Contract run against the real runtime (ADR 0017). Uses the modules the Setup page installed (MW_REAL_SPEECH=1), or
 * MW_SPEECH_PYTHON and MW_WHISPER_DIR. Opt in with MW_REAL_SPEECH=1 (it takes a minute); skipped otherwise.
 */
const tools = join(homedir(), 'Library', 'Application Support', 'Motionwright', 'tools')
const installed = (id: string): string | undefined => {
  if (!process.env['MW_REAL_SPEECH']) return undefined
  try {
    const state = JSON.parse(readFileSync(join(tools, 'state.json'), 'utf8')) as {
      installed: Record<string, { binPath: string }>
    }
    const bin = state.installed[id]?.binPath
    return bin && existsSync(bin) ? bin : undefined
  } catch {
    return undefined
  }
}
const python = process.env['MW_SPEECH_PYTHON'] ?? installed('speech-runtime')
const whisperDir =
  process.env['MW_WHISPER_DIR'] ??
  (installed('whisper-small-en') ? dirname(installed('whisper-small-en') ?? '') : undefined)
const script = join(import.meta.dirname, 'sidecar', 'speech.py')
const deps = (modelDir: string | undefined) => ({
  python: async () => python,
  script,
  exec: execWithInput(),
  modelDir: async () => modelDir,
})

const transcribers = python && whisperDir ? describe : describe.skip

transcribers('real faster-whisper transcriber', () => {
  runTranscriberContract('WhisperTranscriber', () => createWhisperTranscriber(deps(whisperDir)))
})
