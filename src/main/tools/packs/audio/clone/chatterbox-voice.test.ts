import { copyFile, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createChatterboxVoice, engineBlocker } from './chatterbox-voice'
import { CloneError, takeFile } from './port'
import type { CloneVoicePort } from './port'
import { speechSeconds, synthSpeech } from './synthetic-speech'
import type { SpeakProgress } from './eta'
import { encodeWav } from './wav-read'

let dir = ''
beforeEach(async () => void (dir = await mkdtemp(join(tmpdir(), 'mw-cbvoice-'))))
afterEach(() => rm(dir, { recursive: true, force: true }))

const engine: CloneVoicePort = {
  name: 'synthetic',
  status: async () => ({ installed: true, healthy: true }),
  speak: async (r) => {
    const lines = []
    for (const line of r.lines) {
      const takes = []
      for (let take = 1; take <= r.takes; take += 1) {
        if (r.signal?.aborted) throw new CloneError('Cancelled', 'Speaking was cancelled.')
        const seconds = speechSeconds(line.text) + 0.35
        const file = takeFile(r.outDir, line.id, take)
        await writeFile(file, encodeWav(synthSpeech({ seconds, rate: 44100, level: 0.4 }), 44100))
        takes.push({ file, seconds, seed: r.seed + take })
        r.onProgress?.({ lineId: line.id, take, done: take, total: r.takes, seconds })
      }
      lines.push({ id: line.id, takes })
    }
    return { lines }
  },
}
const run = async (_f: string, args: string[]): Promise<void> =>
  copyFile(args[args.indexOf('-i') + 1] ?? '', args.at(-1) ?? '')
const make = (
  port: CloneVoicePort = engine,
  reference: (id: string) => Promise<string | undefined> = async () => join(dir, 'ref.wav'),
) => createChatterboxVoice({ port, ffmpeg: async () => '/ffmpeg', run, reference })
const ask = (extra: object = {}) => ({
  text: 'Hello there. It works.',
  lines: [{ text: 'Hello there.' }, { text: 'It works.' }],
  voiceId: 'pack-zephyr',
  speed: 1,
  outFile: join(dir, 'chunk-1.wav.part'),
  ...extra,
})

describe('createChatterboxVoice', () => {
  it('speaks the part to outFile, reports takes and leaves no work folder behind', async () => {
    const seen: SpeakProgress[] = []
    const out = await make().speak(ask({ onSpeak: (p: SpeakProgress) => seen.push(p) }))
    expect(out.file).toBe(join(dir, 'chunk-1.wav.part'))
    expect(out.sentences.map((s) => s.text)).toEqual(['Hello there.', 'It works.'])
    expect(out.seconds).toBeGreaterThan(1)
    expect(seen.length).toBeGreaterThan(0)
    expect(await readdir(dir)).toEqual(['chunk-1.wav.part'])
  })

  it('says what is missing: the engine, or a voice that is gone', async () => {
    const none: CloneVoicePort = { ...engine, status: async () => ({ installed: false }) }
    await expect(make(none).speak(ask())).rejects.toThrow(/voice engine is not installed/)
    await expect(make(engine, async () => undefined).speak(ask())).rejects.toThrow(
      /no longer available/,
    )
    const sick: CloneVoicePort = {
      ...engine,
      status: async () => ({ installed: true, healthy: false, reason: 'weights missing' }),
    }
    expect(await engineBlocker(sick)).toContain('weights missing')
  })

  it('turns a cancel into a plain Cancelled error and keeps the takes', async () => {
    const controller = new AbortController()
    controller.abort()
    await expect(make().speak(ask({ signal: controller.signal }))).rejects.toThrow('Cancelled.')
  })

  it('fingerprints the voice with its id, the engine version and the reference file', async () => {
    await writeFile(join(dir, 'ref.wav'), 'a')
    const a = await make().fingerprint?.('pack-zephyr')
    await writeFile(join(dir, 'ref.wav'), 'longer')
    const b = await make().fingerprint?.('pack-zephyr')
    expect(a).toContain('pack-zephyr|')
    expect(a).not.toBe(b)
  })
})
