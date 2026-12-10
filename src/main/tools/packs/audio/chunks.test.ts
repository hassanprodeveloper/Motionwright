import { describe, expect, it } from 'vitest'
import { chunkSeconds, chunkTimeoutMs, estimateSeconds, splitIntoChunks, splitLong } from './chunks'

const sentence = 'This is a sentence of about sixty characters, give or take one.'
const many = (n: number) => Array.from({ length: n }, () => ({ text: sentence }))
const first = (n: number) => {
  const [c] = splitIntoChunks(many(n), 1)
  if (!c) throw new Error('no chunk')
  return c
}

describe('voiceover chunks (spec 054)', () => {
  it('AC-1: groups whole lines, each chunk at most ~40 s, none empty, order kept', () => {
    const lines = many(60)
    const chunks = splitIntoChunks(lines, 1)
    expect(chunks.length).toBeGreaterThan(3)
    for (const c of chunks) {
      expect(c.pieces.length).toBeGreaterThan(0)
      expect(chunkSeconds(c, 1)).toBeLessThanOrEqual(40)
    }
    expect(chunks.flatMap((c) => c.pieces.map((p) => p.line))).toEqual(lines.map((_, i) => i))
    expect(chunks.map((c) => c.index)).toEqual(chunks.map((_, i) => i))
  })

  it('AC-1: faster speech fits more per chunk; a short script is one chunk', () => {
    expect(splitIntoChunks(many(5), 1)).toHaveLength(1)
    expect(splitIntoChunks(many(60), 2).length).toBeLessThan(splitIntoChunks(many(60), 1).length)
  })

  it('AC-1: one sentence longer than a chunk is split at a comma or a word, losing no text', () => {
    const long = Array.from({ length: 40 }, (_, i) => `word${String(i)}`).join(' ')
    const withCommas = `${long.slice(0, 200)}, ${long.slice(200)}`
    for (const text of [long, withCommas]) {
      const parts = splitLong(text, 100)
      expect(parts.every((p) => p.length <= 100 && p.length > 0)).toBe(true)
      expect(parts.join(' ').replace(/\s+/g, ' ')).toBe(text.replace(/\s+/g, ' '))
    }
    expect(splitLong(withCommas, 250)[0]?.endsWith(',')).toBe(true)
    const chunks = splitIntoChunks([{ text: long, pause: 'beat' }], 1, 5)
    const pieces = chunks.flatMap((c) => c.pieces)
    expect(pieces.length).toBeGreaterThan(1)
    expect(pieces.slice(0, -1).every((p) => p.pause === 'none' && p.line === 0)).toBe(true)
    expect(pieces.at(-1)?.pause).toBe('beat')
  })

  it('AC-2: the time limit scales with length, between 60 s and 300 s', () => {
    expect(chunkTimeoutMs(first(1), 1)).toBe(60_000)
    expect(chunkTimeoutMs(first(10), 1)).toBeGreaterThan(60_000)
    expect(chunkTimeoutMs(first(10), 1)).toBeLessThanOrEqual(300_000)
    expect(estimateSeconds('x'.repeat(150), 1)).toBe(10)
  })
})
