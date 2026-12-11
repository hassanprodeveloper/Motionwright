import { writeFile } from 'node:fs/promises'
import { createKokoroVoice, createWhisperTranscriber } from './live/sidecar'
import type { Exec } from './live/sidecar'
import type { Transcriber, Voice } from './ports'
import { TONE_RATE } from './fakes'
import { wavFile } from './stitch'

/** Spec 054 test double of `speech.py`: same JSON contract, real WAV files, a pause after EVERY unit (also the last). */
export type FakeSidecar = { exec: Exec; calls: string[]; voice: Voice; transcriber: Transcriber }

type Unit = { text: string; pauseAfter: number }

export function fakeSidecar(
  opts: { failOn?: (call: number) => 'timeout' | undefined; secondsPerChar?: number } = {},
): FakeSidecar {
  const calls: string[] = []
  const perChar = opts.secondsPerChar ?? 0.05
  const exec: Exec = async (_file, args, input, o) => {
    const command = args.at(-1) ?? ''
    calls.push(command)
    if (o?.signal?.aborted) return { ok: false, error: 'cancelled' }
    if (opts.failOn?.(calls.length) === 'timeout')
      return { ok: false, error: 'took too long', timedOut: true }
    const req = JSON.parse(input) as { units?: Unit[]; out?: string }
    if (command === 'transcribe')
      return { ok: true, stdout: JSON.stringify({ words: [{ text: 'Hi', start: 0, end: 0.3 }] }) }
    const pcm: Buffer[] = []
    const spans: { start: number; end: number }[] = []
    let clock = 0
    for (const u of req.units ?? []) {
      const samples = Math.round(u.text.length * perChar * TONE_RATE)
      const body = Buffer.alloc(samples * 2)
      for (let i = 0; i < samples; i += 1) body.writeInt16LE(3000, i * 2)
      const gap = Math.floor(TONE_RATE * u.pauseAfter + 1e-6)
      pcm.push(body, Buffer.alloc(gap * 2))
      const seconds = samples / TONE_RATE
      spans.push({ start: clock, end: clock + seconds })
      clock += seconds + gap / TONE_RATE
    }
    await writeFile(req.out ?? '', wavFile(Buffer.concat(pcm), TONE_RATE))
    const last = req.units?.at(-1)?.pauseAfter ?? 0
    return { ok: true, stdout: JSON.stringify({ seconds: clock - last, units: spans }) }
  }
  const deps = {
    python: async () => 'python',
    script: 'speech.py',
    exec,
    modelDir: async () => '/m',
  }
  return {
    exec,
    calls,
    voice: createKokoroVoice(deps),
    transcriber: createWhisperTranscriber(deps),
  }
}
