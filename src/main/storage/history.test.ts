import { mkdir, mkdtemp, readdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createVersionStore } from '../versions/store'
import { createHistoryClearer } from './history'
import { realFs } from './fs'

let root: string
const names: Record<string, string> = { a: 'Alpha', b: 'Beta', c: 'Gamma' }

const record = (n: number): string =>
  JSON.stringify({
    id: `v${n}`,
    number: n,
    stage: 'final',
    createdAt: '2026-01-01T00:00:00.000Z',
    draftFile: `versions/v${n}/output.mp4`,
    outputFile: `versions/v${n}/output.mp4`,
  })

const version = async (g: string, n: number, size: number): Promise<void> => {
  const dir = join(root, g, 'versions', `v${n}`)
  await mkdir(dir, { recursive: true })
  await writeFile(join(dir, 'output.mp4'), Buffer.alloc(size))
  await writeFile(join(dir, 'version.json'), record(n))
}

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'mw-history-'))
  await version('a', 1, 100)
  await version('a', 2, 40)
  await version('a', 3, 1000)
  await version('b', 1, 7)
  await version('b', 2, 500)
  await version('c', 1, 9)
  await mkdir(join(root, 'a', '.trash', 'stamp', 'v4'), { recursive: true })
  await writeFile(join(root, 'a', '.trash', 'stamp', 'v4', 'output.mp4'), Buffer.alloc(11))
})

const make = (busy: string[] = [], onRemoved = vi.fn(async () => undefined)) => {
  const versions = createVersionStore((g) => join(root, g))
  const clearer = createHistoryClearer({
    root,
    fs: realFs,
    versions,
    generations: async () => Object.entries(names).map(([id, title]) => ({ id, title })),
    isBusy: (id) => busy.includes(id),
    onRemoved,
  })
  return { clearer, versions, onRemoved }
}

describe('clear history', () => {
  it('previews the bytes per generation without deleting', async () => {
    const { clearer } = make()
    const preview = await clearer.clear({ ids: 'all', dryRun: true })
    expect(preview.perGeneration).toEqual([
      { id: 'a', title: 'Alpha', bytes: 100 + 40 + 11 + record(1).length + record(2).length },
      { id: 'b', title: 'Beta', bytes: 7 + record(1).length },
    ])
    expect(preview.bytes).toBe(158 + 3 * record(1).length)
    expect(await readdir(join(root, 'a', 'versions'))).toHaveLength(3)
  })

  it('clears the chosen generations and keeps the current versions', async () => {
    const { clearer, versions, onRemoved } = make()
    const result = await clearer.clear({ ids: ['a'], dryRun: false })
    expect(result.bytes).toBe(151 + 2 * record(1).length)
    expect((await versions.list('a')).map((v) => v.id)).toEqual(['v3'])
    expect((await versions.list('b')).map((v) => v.id)).toEqual(['v2', 'v1'])
    expect(onRemoved).toHaveBeenCalledWith('a', ['v2', 'v1'])
  })

  it('clears all generations', async () => {
    const { clearer, versions } = make()
    await clearer.clear({ ids: 'all', dryRun: false })
    expect((await versions.list('b')).map((v) => v.id)).toEqual(['v2'])
    expect((await versions.list('c')).map((v) => v.id)).toEqual(['v1'])
  })

  it('refuses a busy generation and says which', async () => {
    const { clearer, versions } = make(['a'])
    await expect(clearer.clear({ ids: ['a', 'b'], dryRun: false })).rejects.toThrow(/Alpha/)
    await expect(clearer.clear({ ids: 'all', dryRun: true })).rejects.toThrow(/Alpha/)
    expect(await versions.list('b')).toHaveLength(2)
  })

  it('ignores ids that do not exist', async () => {
    const { clearer } = make()
    const preview = await clearer.clear({ ids: ['zzz'], dryRun: true })
    expect(preview).toEqual({ bytes: 0, perGeneration: [] })
  })
})
