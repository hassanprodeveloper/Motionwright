import { spawn } from 'node:child_process'
import { z } from 'zod'
import { Sentence, Word } from '@shared/audio'
import type { Transcriber } from './transcriber-port'
import type { Voice } from './voice-port'

/** Runs a program with `input` on stdin. Never throws; `error` is one plain line. */
export type Exec = (
  file: string,
  args: string[],
  input: string,
) => Promise<{ ok: true; stdout: string } | { ok: false; error: string }>

/** The speech sidecar is a separate process (ADR 0017): JSON in on stdin, JSON out on stdout. */
export const execWithInput =
  (timeoutMs = 300_000): Exec =>
  (file, args, input) =>
    new Promise((resolve) => {
      const child = spawn(file, args, {
        windowsHide: true,
        env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
      })
      let stdout = ''
      let stderr = ''
      const timer = setTimeout(() => child.kill(), timeoutMs)
      child.stdout.on('data', (d: Buffer) => (stdout += d.toString('utf8')))
      child.stderr.on('data', (d: Buffer) => (stderr += d.toString('utf8')))
      child.on('error', (e) => {
        clearTimeout(timer)
        resolve({ ok: false, error: e.message })
      })
      child.on('close', (code) => {
        clearTimeout(timer)
        const line = stderr.trim().split('\n').at(-1) ?? ''
        resolve(
          code === 0
            ? { ok: true, stdout }
            : { ok: false, error: line || `exited with code ${String(code)}` },
        )
      })
      child.stdin.end(input)
    })

type Deps = {
  python: () => Promise<string | undefined>
  /** Absolute path of speech.py. */
  script: string
  exec: Exec
  modelDir: () => Promise<string | undefined>
}

async function call<T>(
  deps: Deps,
  command: string,
  request: object,
  schema: z.ZodType<T>,
  what: string,
): Promise<T> {
  const [python, modelDir] = [await deps.python(), await deps.modelDir()]
  if (!python || !modelDir)
    throw new Error(`The ${what} is not installed. Install it on the Setup page.`)
  const done = await deps.exec(
    python,
    ['-I', deps.script, command],
    JSON.stringify({ modelDir, ...request }),
  )
  if (!done.ok)
    throw new Error(`Could not ${command === 'speak' ? 'speak' : 'transcribe'}: ${done.error}`)
  try {
    return schema.parse(JSON.parse(done.stdout))
  } catch {
    throw new Error(`The ${what} gave an unexpected answer.`)
  }
}

const Spoken = z.object({ seconds: z.number().positive(), sentences: z.array(Sentence) })
const Heard = z.object({ words: z.array(Word) })
const PRESET = /^[a-z]{2}_[a-z]+$/i

/** Kokoro preset voices through the downloaded runtime. Preset ids only: no cloning (ADR 0007). */
export function createKokoroVoice(deps: Deps): Voice {
  return {
    name: 'kokoro',
    speak: async ({ text, voiceId, speed, outFile }) => {
      if (!PRESET.test(voiceId)) throw new Error('Only a preset voice can speak a script.')
      const r = await call(
        deps,
        'speak',
        { voice: voiceId, speed, text, out: outFile },
        Spoken,
        'voice module',
      )
      return { file: outFile, seconds: r.seconds, sentences: r.sentences }
    },
  }
}

/** faster-whisper small.en through the same runtime. */
export function createWhisperTranscriber(deps: Deps): Transcriber {
  return {
    name: 'faster-whisper',
    transcribe: async (audioFile) =>
      (await call(deps, 'transcribe', { audio: audioFile }, Heard, 'transcriber')).words,
  }
}
