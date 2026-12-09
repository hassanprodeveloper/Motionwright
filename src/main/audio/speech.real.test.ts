import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { homedir } from 'node:os'
import { describe, vi } from 'vitest'

vi.setConfig({ testTimeout: 180_000 })
import { runTranscriberContract, runVoiceContract } from './contract-speech'
import { createKokoroVoice, createWhisperTranscriber, execWithInput } from './sidecar'
import { createFakeVoice } from './fake-speech'
import { readFile, writeFile } from 'node:fs/promises'

/**
 * Contract run against the real runtime (ADR 0017). Uses the modules the Setup page installed (MW_REAL_SPEECH=1), or
 * MW_SPEECH_PYTHON, MW_KOKORO_DIR and MW_WHISPER_DIR. Opt in with MW_REAL_SPEECH=1 (it takes a minute); skipped otherwise.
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
const kokoroDir =
  process.env['MW_KOKORO_DIR'] ??
  (installed('kokoro-voices') ? dirname(installed('kokoro-voices') ?? '') : undefined)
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

const voices = python && kokoroDir ? describe : describe.skip
const transcribers = python && whisperDir ? describe : describe.skip

voices('real Kokoro voice', () => {
  runVoiceContract('KokoroVoice', () => createKokoroVoice(deps(kokoroDir)))
})

transcribers('real faster-whisper transcriber', () => {
  runTranscriberContract(
    'WhisperTranscriber',
    () => createWhisperTranscriber(deps(whisperDir)),
    async (file) => {
      // Real speech to transcribe: the real voice if present, else a recording from the fake (tone only).
      const voice = kokoroDir ? createKokoroVoice(deps(kokoroDir)) : createFakeVoice()
      await voice.speak({
        text: 'Welcome to the show. Today we talk about captions.',
        voiceId: 'af_heart',
        speed: 1,
        outFile: file,
      })
      await writeFile(file, await readFile(file))
    },
  )
})
