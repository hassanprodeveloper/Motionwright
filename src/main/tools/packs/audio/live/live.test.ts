import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { planDelivery } from './delivery'
import { createLiveAudio } from './index'
import type { Exec } from './sidecar'
import { createSynthMusic } from './synth-music'

describe('live audio ports (spec 052 Phase 2)', () => {
  it('plans delivery: a script becomes lines with pauses and the last line has none', () => {
    const plan = planDelivery({ script: 'Hello there. Is it ready? Yes, it is!' })
    expect(plan.lines).toHaveLength(3)
    expect(plan.units.at(-1)?.pauseAfter).toBe(0)
    expect(() => planDelivery({ script: '...' })).toThrow(/no words/i)
  })

  it('synth music is the same file for the same seed and differs for another', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-synth-'))
    const music = createSynthMusic()
    const make = async (name: string, seed: number) => {
      const outFile = join(dir, name)
      await music.generate({ seconds: 3, mood: 'upbeat', seed, outFile })
      return readFile(outFile)
    }
    const [a, b, c] = [await make('a.wav', 1), await make('b.wav', 1), await make('c.wav', 2)]
    expect(a.equals(b)).toBe(true)
    expect(a.equals(c)).toBe(false)
  })

  it('without the speech modules there are no preset voices, no voice and no transcriber', async () => {
    const live = createLiveAudio({ modulePath: async () => undefined, root: tmpdir() })
    expect(await live.presetVoices()).toBeUndefined()
    expect(await live.runners.voice()).toBeUndefined()
    expect(await live.runners.transcriber()).toBeUndefined()
  })

  it('with the modules installed the voice speaks through the sidecar and maps units to sentences', async () => {
    const root = await mkdtemp(join(tmpdir(), 'mw-speech-'))
    const seen: string[] = []
    const exec: Exec = async (_file, args, input) => {
      seen.push(args.at(-1) ?? '')
      const request = JSON.parse(input) as { units: unknown[] }
      const units = request.units.map((_, i) => ({ start: i, end: i + 0.9 }))
      return { ok: true, stdout: JSON.stringify({ seconds: units.length, units }) }
    }
    const live = createLiveAudio({
      modulePath: async (id) => `/mods/${id}/bin`,
      root,
      exec,
    })
    expect((await live.presetVoices())?.map((v) => v.id)).toContain('af_heart')
    const voice = await live.runners.voice()
    const out = await voice?.speak({
      text: 'Hello there.',
      voiceId: 'af_heart',
      speed: 1,
      outFile: join(root, 'v.wav'),
    })
    expect(seen).toEqual(['speak'])
    expect(out?.sentences[0]?.text).toBe('Hello there.')
    await expect(
      voice?.speak({ text: 'Hi.', voiceId: 'rec-1', speed: 1, outFile: join(root, 'x.wav') }),
    ).rejects.toThrow(/preset/i)
  })
})
