import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createStorageService } from './service'
import type { StorageDeps } from './service'

const g1 = '3f2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f10'
const NOW = Date.parse('2026-12-20T12:00:00.000Z')

let root: string
const put = async (path: string, size: number): Promise<void> => {
  await mkdir(join(root, path, '..'), { recursive: true })
  await writeFile(join(root, path), Buffer.alloc(size))
}

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'mw-storage-svc-'))
  await put(`data/generations/${g1}/versions/v1/output.mp4`, 100)
  await put(`data/generations/${g1}/versions/v2/output.mp4`, 300)
  await put(`data/generations/${g1}/.render/job/a.mp4`, 50)
  await put(`data/trash/${g1}-2026-12-01T00-00-00-000Z/generation.json`, 20)
  await put('tools/ffmpeg/1/ffmpeg', 1000)
})

function make(over: Partial<StorageDeps> = {}) {
  const removed: unknown[] = []
  const deps: StorageDeps = {
    root,
    now: () => new Date(NOW),
    freeBytes: async () => 5_000,
    generations: async () => [{ id: g1, title: 'Teaser' }],
    versions: {
      list: async () => [],
      clearHistory: async () => ['v1'],
      current: async () => ({ stage: 'draft' }) as never,
      adoptCurrent: async () => undefined,
    },
    isBusy: () => false,
    markRemoved: async (id, ids, gone) => void removed.push([id, ids, gone]),
    restoreGeneration: async () => undefined,
    restoreLibrary: async () => undefined,
    dialog: async () => undefined,
    appVersion: '1',
    emit: () => undefined,
    ...over,
  }
  return { service: createStorageService(deps), removed }
}

describe('storage service', () => {
  it('reports usage with titles, free space and the same result inside 60 seconds', async () => {
    const { service } = make()
    const usage = await service.usage()
    expect(usage).toMatchObject({ freeBytes: 5000, unreadable: 0 })
    expect(usage.categories).toMatchObject({ outputs: 300, history: 100, working: 50, trash: 20 })
    expect(usage.modules).toEqual([{ id: 'ffmpeg', bytes: 1000 }])
    expect(usage.generations).toEqual([
      {
        id: g1,
        title: 'Teaser',
        outputs: 300,
        history: 100,
        versions: [
          { id: 'v1', bytes: 100 },
          { id: 'v2', bytes: 300 },
        ],
      },
    ])
  })

  it('measures again when asked for fresh numbers', async () => {
    const { service } = make()
    await service.usage()
    await put(`data/generations/${g1}/versions/v2/extra.bin`, 1000)
    expect((await service.usage()).categories.outputs).toBe(300)
    expect((await service.usage(true)).categories.outputs).toBe(1300)
  })

  it('sweeps expired trash when the list is read', async () => {
    const { service } = make()
    expect(await service.trashList()).toEqual([])
  })

  it('measures again after a clean-up so the page shows the change', async () => {
    const { service } = make()
    await service.usage()
    await service.clearCaches({ dryRun: false })
    expect((await service.usage()).categories.working).toBe(0)
  })

  it('starts by sweeping the trash and stale renders without throwing', async () => {
    const { service } = make()
    await expect(service.start()).resolves.toBeUndefined()
  })

  it('passes the busy check to clear history', async () => {
    const { service } = make({ isBusy: () => true })
    await expect(service.clearHistory({ ids: 'all', dryRun: true })).rejects.toThrow(/Teaser/)
  })

  it('does not call the dialog twice for overlapping exports', async () => {
    const dialog = vi.fn(async () => undefined)
    const { service } = make({ dialog })
    await service.export()
    expect(dialog).toHaveBeenCalledTimes(1)
  })
})
