import { spawn } from 'node:child_process'
import { z } from 'zod'
import type { Transcriber, Voice } from '../ports'
import { Word } from '../schemas'
import type { Sentence } from '../schemas'
import { planDelivery } from './delivery'

/** Per call limits: the job signal kills the process; `timeoutMs` replaces the default limit. */
export type ExecOptions = { signal?: AbortSignal | undefined; timeoutMs?: number | undefined }

/** Runs a program with `input` on stdin. Never throws; `error` is one plain line, `timedOut` marks the time limit. */
export type Exec = (
  file: string,
  args: string[],
  input: string,
  opts?: ExecOptions,
) => Promise<{ ok: true; stdout: string } | { ok: false; error: string; timedOut?: boolean }>

/** The sidecar hit its time limit; the runner turns this into "Part n of N took too long". */
export class SidecarTimeout extends Error {}

/** The speech sidecar is a separate process (ADR 0017): JSON in on stdin, JSON out on stdout. */
export const execWithInput =
  (timeoutMs = 300_000): Exec =>
  (file, args, input, opts = {}) =>
    new Promise((resolve) => {
      const child = spawn(file, args, {
        windowsHide: true,
        env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
      })
      let stdout = ''
      let stderr = ''
      let timedOut = false
      let cancelled = false
      const timer = setTimeout(() => {
        timedOut = true
        child.kill('SIGKILL')
      }, opts.timeoutMs ?? timeoutMs)
      const cancel = (): void => {
        cancelled = true
        child.kill('SIGKILL')
      }
      if (opts.signal?.aborted) cancel()
      else opts.signal?.addEventListener('abort', cancel, { once: true })
      child.stdout.on('data', (d: Buffer) => (stdout += d.toString('utf8')))
      child.stderr.on('data', (d: Buffer) => (stderr += d.toString('utf8')))
      child.on('error', (e) => {
        clearTimeout(timer)
        opts.signal?.removeEventListener('abort', cancel)
        resolve({ ok: false, error: e.message })
      })
      child.on('close', (code) => {
        clearTimeout(timer)
        opts.signal?.removeEventListener('abort', cancel)
        if (cancelled) return resolve({ ok: false, error: 'cancelled' })
        if (timedOut) return resolve({ ok: false, error: 'took too long', timedOut: true })
        const line = stderr.trim().split('\n').at(-1) ?? ''
        resolve(
          code === 0
            ? { ok: true, stdout }
            : { ok: false, error: line || `exited with code ${String(code)}` },
        )
      })
      child.stdin.on('error', () => undefined) // a killed process closes its pipe; `close` reports the result
      child.stdin.end(input)
    })

export type SidecarDeps = {
  python: () => Promise<string | undefined>
  /** Absolute path of speech.py. */
  script: string
  exec: Exec
  modelDir: () => Promise<string | undefined>
}

async function call<T>(
  deps: SidecarDeps,
  command: string,
  request: object,
  schema: z.ZodType<T>,
  what: string,
  opts?: ExecOptions,
): Promise<T> {
  const [python, modelDir] = [await deps.python(), await deps.modelDir()]
  if (!python || !modelDir)
    throw new Error(`The ${what} is not installed. Install it on the Setup page.`)
  const done = await deps.exec(
    python,
    ['-I', deps.script, command],
    JSON.stringify({ modelDir, ...request }),
    opts,
  )
  if (!done.ok && done.timedOut) throw new SidecarTimeout(`The ${what} took too long.`)
  if (!done.ok && opts?.signal?.aborted) throw new Error('Cancelled.')
  if (!done.ok)
    throw new Error(`Could not ${command === 'speak' ? 'speak' : 'transcribe'}: ${done.error}`)
  try {
    return schema.parse(JSON.parse(done.stdout))
  } catch {
    throw new Error(`The ${what} gave an unexpected answer.`)
  }
}

const Spoken = z.object({
  seconds: z.number().positive(),
  units: z.array(z.object({ start: z.number(), end: z.number() })),
})
const Heard = z.object({ words: z.array(Word) })
const PRESET = /^[a-z]{2}_[a-z]+$/i

/** Kokoro preset voices through the downloaded runtime. Preset ids only: no cloning (ADR 0007). */
export const createKokoroVoice = (deps: SidecarDeps): Voice => ({
  speak: async ({ text, lines, voiceId, speed, outFile, signal, timeoutMs }) => {
    if (!PRESET.test(voiceId)) throw new Error('Only a preset voice can speak a script.')
    const plan = planDelivery({ script: text, lines }, speed)
    const r = await call(
      deps,
      'speak',
      { voice: voiceId, units: plan.units, out: outFile },
      Spoken,
      'voice module',
      { signal, timeoutMs },
    )
    if (r.units.length !== plan.units.length)
      throw new Error('The voice module gave an unexpected answer.')
    const sentences = plan.lines.map((line, i): Sentence => {
      const own = plan.units.flatMap((u, n) => (u.line === i ? [r.units[n]] : []))
      return { text: line.text, start: own[0]?.start ?? 0, end: own.at(-1)?.end ?? 0 }
    })
    return { file: outFile, seconds: r.seconds, sentences }
  },
})

/** faster-whisper small.en through the same runtime. */
export const createWhisperTranscriber = (deps: SidecarDeps): Transcriber => ({
  transcribe: async (audioFile, opts) =>
    (await call(deps, 'transcribe', { audio: audioFile }, Heard, 'transcriber', opts)).words,
})
