import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { TONE_RATE as RATE, tone } from './fakes'
import { joinWavs, parseWav, shiftSentences, shiftWords } from './stitch'

describe('voiceover stitching (spec 054)', () => {
  it('AC-4: joins parts with the pause between them and reports where each part starts', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-stitch-'))
    const [a, b, c] = ['a.wav', 'b.wav', 'c.wav'].map((n) => join(dir, n)) as [
      string,
      string,
      string,
    ]
    await writeFile(a, tone(1))
    await writeFile(b, tone(2))
    await writeFile(c, tone(0.5))
    const out = join(dir, 'out.wav')
    const r = await joinWavs([a, b, c], [0.5, 0.25, 9], out)
    expect(r.starts).toEqual([0, 1.5, 3.75])
    expect(r.seconds).toBeCloseTo(4.25, 5)
    const joined = parseWav(await readFile(out))
    expect(joined.pcm.length / 2 / RATE).toBeCloseTo(4.25, 5)
    expect(joined.pcm.readInt16LE(Math.round(1.2 * RATE) * 2)).toBe(0) // inside the first pause
    expect(joined.pcm.readInt16LE(Math.round(1.6 * RATE) * 2)).toBe(1000)
  })

  it('AC-4: refuses a part that is not mono 16-bit WAV', () => {
    expect(() => parseWav(Buffer.from('not a wav file at all'))).toThrow(/WAV/)
  })

  it('AC-4: shifts sentence and word times by the chunk start', () => {
    expect(shiftSentences([{ text: 'Hi.', start: 0.5, end: 1 }], 10)).toEqual([
      { text: 'Hi.', start: 10.5, end: 11 },
    ])
    expect(shiftWords([{ text: 'Hi', start: 0, end: 0.4 }], 2)[0]).toMatchObject({
      start: 2,
      end: 2.4,
    })
  })
})
