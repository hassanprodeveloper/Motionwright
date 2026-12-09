import { mkdir, mkdtemp, stat, utimes, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { realFs } from './fs'
import { sweepStaleRenders } from './render-sweep'
import { createTrash } from './trash'

const g1 = '3f2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f10'
const g2 = '4a2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f11'
const DAY = 86_400_000
const NOW = Date.parse('2026-12-20T12:00:00.000Z')

let data: string
const put = async (path: string, size = 10): Promise<void> => {
  await mkdir(join(data, path, '..'), { recursive: true })
  await writeFile(join(data, path), Buffer.alloc(size))
}
const exists = (path: string): Promise<boolean> =>
  stat(join(data, path)).then(
    () => true,
    () => false,
  )

beforeEach(async () => {
  data = await mkdtemp(join(tmpdir(), 'mw-sweep-'))
})

const trash = (now: number) =>
  createTrash({ dataRoot: data, fs: realFs, now: () => new Date(now), titleOf: async () => 'T' })

describe('trash expiry', () => {
  it('removes items older than 14 days and keeps newer ones', async () => {
    await put(`trash/${g1}-2026-12-05T12-00-00-000Z/generation.json`) // 15 days old
    await put(`trash/${g2}-2026-12-07T12-00-00-000Z/generation.json`) // 13 days old
    await put(`generations/${g1}/.trash/2026-12-01T00-00-00-000Z/v2/output.mp4`, 20)
    const swept = await trash(NOW).sweep()
    expect(swept).toEqual({ count: 2, bytes: 30 })
    expect(await exists(`trash/${g1}-2026-12-05T12-00-00-000Z`)).toBe(false)
    expect(await exists(`trash/${g2}-2026-12-07T12-00-00-000Z`)).toBe(true)
    expect(await exists(`generations/${g1}/.trash`)).toBe(false)
  })

  it('expires exactly at 14 days, not before', async () => {
    await put(`trash/${g1}-2026-12-06T12-00-00-000Z/generation.json`)
    expect((await trash(NOW - 1).sweep()).count).toBe(0)
    expect((await trash(NOW).sweep()).count).toBe(1)
  })
})

describe('stale render folders', () => {
  const touch = async (path: string, ageMs: number): Promise<void> => {
    const at = new Date(NOW - ageMs)
    await utimes(join(data, path), at, at)
  }

  it('removes render temp folders older than one day at start', async () => {
    await put(`generations/${g1}/.render/old/a.mp4`)
    await put(`generations/${g1}/.render/new/a.mp4`)
    await touch(`generations/${g1}/.render/old`, 2 * DAY)
    await touch(`generations/${g1}/.render/new`, DAY / 2)
    const result = await sweepStaleRenders({
      root: join(data, 'generations'),
      now: () => new Date(NOW),
      isBusy: () => false,
    })
    expect(result.count).toBe(1)
    expect(await exists(`generations/${g1}/.render/old`)).toBe(false)
    expect(await exists(`generations/${g1}/.render/new`)).toBe(true)
  })

  it('leaves a busy generation alone', async () => {
    await put(`generations/${g1}/.render/old/a.mp4`)
    await touch(`generations/${g1}/.render/old`, 3 * DAY)
    const result = await sweepStaleRenders({
      root: join(data, 'generations'),
      now: () => new Date(NOW),
      isBusy: () => true,
    })
    expect(result.count).toBe(0)
    expect(await exists(`generations/${g1}/.render/old`)).toBe(true)
  })
})
