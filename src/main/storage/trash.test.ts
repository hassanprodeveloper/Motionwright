import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { realFs } from './fs'
import { createTrash } from './trash'

const g1 = '3f2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f10'
const g2 = '4a2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f11'
const lib = '5a2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f12'
const kit = '6a2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f13'
const DAY = 86_400_000
const NOW = Date.parse('2026-12-10T00:00:00.000Z')

let data: string
const put = async (path: string, text: string | number): Promise<void> => {
  await mkdir(join(data, path, '..'), { recursive: true })
  await writeFile(join(data, path), typeof text === 'number' ? Buffer.alloc(text) : text)
}

beforeEach(async () => {
  data = await mkdtemp(join(tmpdir(), 'mw-trash-'))
  // a deleted generation (4 days ago), a library entry (1 day ago), a brand kit (20 days ago)
  await put(
    `trash/${g1}-2026-12-06T00-00-00-000Z/generation.json`,
    JSON.stringify({ title: 'Old teaser' }),
  )
  await put(`trash/${g1}-2026-12-06T00-00-00-000Z/versions/v1/output.mp4`, 100)
  await put(
    `trash/library-voices-${lib}-${NOW - DAY}/entry.json`,
    JSON.stringify({ name: 'My voice' }),
  )
  await put(`trash/library-voices-${lib}-${NOW - DAY}/voice.wav`, 50)
  await put(`trash/brand-${kit}-${NOW - 20 * DAY}/kit.json`, JSON.stringify({ name: 'Acme' }))
  // rolled back versions of a live generation
  await put(`generations/${g2}/.trash/2026-12-09T00-00-00-000Z/v2/output.mp4`, 30)
  await put(`generations/${g2}/.trash/2026-12-09T00-00-00-000Z/v3/output.mp4`, 40)
})

const trash = () =>
  createTrash({
    dataRoot: data,
    fs: realFs,
    now: () => new Date(NOW),
    titleOf: async (id) => (id === g2 ? 'Live video' : undefined),
  })

describe('trash list', () => {
  it('lists both trashes in one list with names, sizes and expiry', async () => {
    const items = await trash().list()
    const byKind = Object.fromEntries(items.map((i) => [i.kind, i]))
    expect(items).toHaveLength(4)
    expect(byKind.generation).toMatchObject({
      name: 'Old teaser',
      deletedAt: '2026-12-06T00:00:00.000Z',
      expiresAt: '2026-12-20T00:00:00.000Z',
    })
    expect(byKind.generation?.bytes).toBeGreaterThanOrEqual(100)
    expect(byKind.library).toMatchObject({ name: 'My voice', restorable: true })
    expect(byKind['brand-kit']).toMatchObject({ name: 'Acme' })
    expect(byKind['version-set']).toMatchObject({
      name: 'Live video: v2, v3',
      bytes: 70,
      deletedAt: '2026-12-09T00:00:00.000Z',
    })
  })

  it('lists the newest first', async () => {
    const items = await trash().list()
    const times = items.map((i) => i.deletedAt)
    expect(times).toEqual([...times].sort().reverse())
  })

  it('is empty when nothing was deleted', async () => {
    const empty = await mkdtemp(join(tmpdir(), 'mw-trash-empty-'))
    const none = createTrash({
      dataRoot: empty,
      fs: realFs,
      now: () => new Date(NOW),
      titleOf: async () => undefined,
    })
    expect(await none.list()).toEqual([])
  })
})
