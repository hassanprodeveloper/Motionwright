import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { stat } from 'node:fs/promises'
import { beforeEach, describe, expect, it } from 'vitest'
import { realFs } from './fs'
import { parseTrashName } from './trash-names'
import { createTrash } from './trash'

const col = '7a2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f14'
const DAY = 86_400_000
const NOW = Date.parse('2026-12-10T00:00:00.000Z')

let data: string
const folder = (ageDays: number): string => `collection-${col}-${NOW - ageDays * DAY}`
const put = async (name: string): Promise<void> => {
  await mkdir(join(data, 'trash', name), { recursive: true })
  await writeFile(join(data, 'trash', name, 'collection.json'), '{"name":"Launch week"}')
}
const make = () =>
  createTrash(
    { dataRoot: data, fs: realFs, now: () => new Date(NOW), titleOf: async () => undefined },
    {
      isBusy: () => false,
      restoreGeneration: async () => undefined,
      restoreLibrary: async () => undefined,
      versionsRestored: async () => undefined,
    },
  )

beforeEach(async () => {
  data = await mkdtemp(join(tmpdir(), 'mw-trash-collection-'))
})

describe('trashed collections in the unified trash', () => {
  it('reads the folder name the collection store writes', () => {
    expect(parseTrashName(`collection-${col}-1764584430456`)).toEqual({
      kind: 'collection',
      deletedAt: new Date(1764584430456),
      id: col,
    })
  })

  it('lists a trashed collection with its name and expiry', async () => {
    await put(folder(3))
    const [item] = await make().list()
    expect(item).toMatchObject({ kind: 'collection', name: 'Launch week', restorable: true })
    expect(Date.parse(item?.expiresAt ?? '')).toBe(NOW - 3 * DAY + 14 * DAY)
  })

  it('restores it to the collections folder', async () => {
    await put(folder(1))
    const [item] = await make().list()
    await make().restore(item?.id ?? '')
    expect(await readFile(join(data, 'collections', `${col}.json`), 'utf8')).toContain('Launch')
    expect(await make().list()).toEqual([])
  })

  it('refuses to restore over a collection with the same id', async () => {
    await put(folder(1))
    await mkdir(join(data, 'collections'), { recursive: true })
    await writeFile(join(data, 'collections', `${col}.json`), '{}')
    const [item] = await make().list()
    await expect(make().restore(item?.id ?? '')).rejects.toThrow(/already exists/)
  })

  it('sweeps one older than 14 days and keeps a newer one', async () => {
    await put(folder(15))
    expect(await make().sweep()).toMatchObject({ count: 1 })
    await put(folder(2))
    expect(await make().sweep()).toMatchObject({ count: 0 })
    expect(await stat(join(data, 'trash', folder(2)))).toBeTruthy()
  })
})
