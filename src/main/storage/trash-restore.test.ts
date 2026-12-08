import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { realFs } from './fs'
import { createTrash } from './trash'
import type { TrashActions } from './trash'

const g1 = '3f2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f10'
const g2 = '4a2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f11'
const lib = '5a2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f12'
const kit = '6a2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f13'
const DAY = 86_400_000
const NOW = Date.parse('2026-12-10T00:00:00.000Z')
const GEN_FOLDER = `${g1}-2026-12-06T00-00-00-000Z`

let data: string
let calls: string[]
const put = async (path: string, text: string | number): Promise<void> => {
  await mkdir(join(data, path, '..'), { recursive: true })
  await writeFile(join(data, path), typeof text === 'number' ? Buffer.alloc(text) : text)
}

beforeEach(async () => {
  calls = []
  data = await mkdtemp(join(tmpdir(), 'mw-trash-restore-'))
  await put(`trash/${GEN_FOLDER}/generation.json`, JSON.stringify({ title: 'Old teaser' }))
  await put(`trash/library-voices-${lib}-${NOW - DAY}/entry.json`, '{"name":"My voice"}')
  await put(`trash/brand-${kit}-${NOW - DAY}/kit.json`, '{"name":"Acme"}')
  await put(`generations/${g2}/.trash/2026-12-09T00-00-00-000Z/v2/output.mp4`, 30)
  await put(`generations/${g2}/.trash/2026-12-09T00-00-00-000Z/v3/output.mp4`, 40)
})

const make = (busy = false) => {
  const actions: TrashActions = {
    isBusy: () => busy,
    restoreGeneration: async (folder) => void calls.push(`generation:${folder}`),
    restoreLibrary: async (library, folder) => void calls.push(`library:${library}:${folder}`),
    versionsRestored: async (id, versions) =>
      void calls.push(`versions:${id}:${versions.join(',')}`),
  }
  return createTrash(
    { dataRoot: data, fs: realFs, now: () => new Date(NOW), titleOf: async () => 'Live video' },
    actions,
  )
}
const find = async (kind: string, busy = false) => {
  const item = (await make(busy).list()).find((i) => i.kind === kind)
  if (!item) throw new Error(`no ${kind}`)
  return item
}

describe('trash restore', () => {
  it('restores a generation and a library entry through the existing restore', async () => {
    await make().restore((await find('generation')).id)
    await make().restore((await find('library')).id)
    expect(calls).toEqual([
      `generation:${GEN_FOLDER}`,
      `library:voices:library-voices-${lib}-${NOW - DAY}`,
    ])
  })

  it('restores a brand kit folder', async () => {
    await make().restore((await find('brand-kit')).id)
    expect((await make().list()).some((i) => i.kind === 'brand-kit')).toBe(false)
    expect(await readFile(join(data, 'brand-kits', kit, 'kit.json'), 'utf8')).toContain('Acme')
  })

  it('restores a version set when no newer version took the number', async () => {
    const set = await find('version-set')
    expect(set.restorable).toBe(true)
    await make().restore(set.id)
    const back = await readFile(join(data, 'generations', g2, 'versions', 'v3', 'output.mp4'))
    expect(back).toHaveLength(40)
    expect(calls).toEqual([`versions:${g2}:v2,v3`])
    expect((await make().list()).some((i) => i.kind === 'version-set')).toBe(false)
  })

  it('shows a version set as not restorable when a newer version took its number', async () => {
    await put(`generations/${g2}/versions/v2/version.json`, '{}')
    const set = await find('version-set')
    expect(set.restorable).toBe(false)
    expect(set.reason).toMatch(/v2/)
    await expect(make().restore(set.id)).rejects.toThrow(/v2/)
  })

  it('refuses to restore versions while the generation is busy', async () => {
    const set = await find('version-set')
    await expect(make(true).restore(set.id)).rejects.toThrow(/finish/)
  })

  it('rejects an unknown or malformed trash id', async () => {
    await expect(make().restore('t:../../etc')).rejects.toThrow()
    await expect(make().restore('t:missing')).rejects.toThrow()
    await expect(make().empty({ trashId: 'x' })).rejects.toThrow()
  })
})

describe('trash empty', () => {
  it('shows the freed size on a dry run, then deletes one item', async () => {
    const set = await find('version-set')
    expect(await make().empty({ trashId: set.id, dryRun: true })).toEqual({ bytes: 70 })
    expect(await make().list()).toHaveLength(4)
    expect(await make().empty({ trashId: set.id })).toEqual({ bytes: 70 })
    expect(await make().list()).toHaveLength(3)
  })

  it('empties everything', async () => {
    const before = (await make().list()).reduce((n, i) => n + i.bytes, 0)
    expect(await make().empty({})).toEqual({ bytes: before })
    expect(await make().list()).toEqual([])
  })
})
