import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { fetchExtras } from './extras'

describe('fetchExtras progress', () => {
  it('reports one 0..total series across the archive and every extra, passing exact sizes', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-extras-p-'))
    const seen: [number, number][] = []
    const sizes: (number | undefined)[] = []
    const extra = (path: string, sizeBytes: number) => ({
      path,
      url: `https://x/${path}`,
      sha256: 'a'.repeat(64),
      sizeBytes,
      kind: 'file' as const,
    })
    await fetchExtras({
      extras: [extra('a', 30), extra('b', 20)],
      dir,
      before: 50,
      total: 100,
      signal: new AbortController().signal,
      onProgress: (d, t) => seen.push([d, t]),
      download: async ({ onProgress, expectedSize }) => {
        sizes.push(expectedSize)
        onProgress?.(expectedSize ?? 0, expectedSize ?? 0)
      },
    })
    expect(seen).toEqual([
      [80, 100],
      [100, 100],
    ])
    expect(sizes).toEqual([30, 20])
  })
})
