import { writeFile } from 'node:fs/promises'
import { planDelivery } from './live/delivery'
import { createWhisperTranscriber, SidecarTimeout } from './live/sidecar'
import type { Exec } from './live/sidecar'
import type { Transcriber, Voice } from './ports'
import { TONE_RATE } from './fakes'
import type { Sentence } from './schemas'
import { wavFile } from './stitch'

/** Spec 054 test double of the speech engines: real WAV files, a pause after every unit but the last. */
export type FakeSidecar = { exec: Exec; calls: string[]; voice: Voice; transcriber: Transcriber }

export function fakeSidecar(
  opts: { failOn?: (call: number) => 'timeout' | undefined; secondsPerChar?: number } = {},
): FakeSidecar {
  const calls: string[] = []
  const perChar = opts.secondsPerChar ?? 0.05
  const exec: Exec = async (_file, args, _input, o) => {
    calls.push(args.at(-1) ?? '')
    if (o?.signal?.aborted) return { ok: false, error: 'cancelled' }
    if (opts.failOn?.(calls.length) === 'timeout')
      return { ok: false, error: 'took too long', timedOut: true }
    return { ok: true, stdout: JSON.stringify({ words: [{ text: 'Hi', start: 0, end: 0.3 }] }) }
  }
  const voice: Voice = {
    speak: async (r) => {
      calls.push('speak')
      if (r.signal?.aborted) throw new Error('Cancelled.')
      if (opts.failOn?.(calls.length) === 'timeout') throw new SidecarTimeout('took too long')
      const plan = planDelivery({ script: r.text, lines: r.lines }, r.speed)
      const pcm: Buffer[] = []
      const spans: { start: number; end: number }[] = []
      let clock = 0
      for (const u of plan.units) {
        const samples = Math.round(u.text.length * perChar * TONE_RATE)
        const body = Buffer.alloc(samples * 2)
        for (let i = 0; i < samples; i += 1) body.writeInt16LE(3000, i * 2)
        const gap = Math.floor(TONE_RATE * u.pauseAfter + 1e-6)
        pcm.push(body, Buffer.alloc(gap * 2))
        const seconds = samples / TONE_RATE
        spans.push({ start: clock, end: clock + seconds })
        clock += seconds + gap / TONE_RATE
      }
      await writeFile(r.outFile, wavFile(Buffer.concat(pcm), TONE_RATE))
      const last = plan.units.at(-1)?.pauseAfter ?? 0
      const sentences = plan.lines.map((line, i): Sentence => {
        const own = plan.units.flatMap((u, n) => (u.line === i ? [spans[n]] : []))
        return { text: line.text, start: own[0]?.start ?? 0, end: own.at(-1)?.end ?? 0 }
      })
      return { file: r.outFile, seconds: clock - last, sentences }
    },
  }
  const deps = {
    python: async () => 'python',
    script: 'speech.py',
    exec,
    modelDir: async () => '/m',
  }
  return { exec, calls, voice, transcriber: createWhisperTranscriber(deps) }
}
