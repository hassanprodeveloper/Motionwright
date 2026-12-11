import { randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { BrandKit } from '@shared/brand-kit'
import type { Output } from '@shared/outputs'
import { draftKit, savedKit } from '../../../verify/testing/fixtures'
import { brandSummary, brandVoice, createBrandKitStore, kitsDir, restoreKit } from './store'

const at = '2026-12-11T10:00:00.000Z'
/** A brand-kit output whose current version v1 holds `kit.json` at `<root>/v1/kit.json`. */
const fakeOutput = (kind: Output['kind'] = 'brand-kit'): Output => ({
  id: randomUUID(),
  sessionId: randomUUID(),
  kind,
  title: 'Acme',
  createdAt: at,
  updatedAt: at,
  current: 'v1',
  lastVersion: 1,
  versions: [{ id: 'v1', createdAt: at, files: ['v1/kit.json'] }],
  collectionIds: [],
})

const setup = async (snapshot: BrandKit) => {
  const data = await mkdtemp(join(tmpdir(), 'mw-data-'))
  const root = join(data, 'outputs-root')
  const file = join(root, 'v1', 'kit.json')
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, JSON.stringify(snapshot))
  const outputs = { absolutePath: (_s: string, _o: string, rel: string) => join(root, rel) }
  return { data, restore: restoreKit(data, outputs) }
}

describe('AC-42 rolling back a brand-kit output restores the kit file', () => {
  it('writes the snapshot to <data>/kits/<id>.json with version = max + 1', async () => {
    const snapshot = { ...savedKit({ tone: 'old tone' }), version: 2 }
    const { data, restore } = await setup(snapshot)
    await mkdir(kitsDir(data), { recursive: true })
    await writeFile(
      join(kitsDir(data), `${snapshot.id}.json`),
      JSON.stringify({ ...snapshot, version: 5 }),
    )
    await restore(fakeOutput())
    const kit = JSON.parse(
      await readFile(join(kitsDir(data), `${snapshot.id}.json`), 'utf8'),
    ) as BrandKit
    expect(kit).toMatchObject({ id: snapshot.id, version: 6, tone: 'old tone' })
  })
  it('recreates a deleted kit', async () => {
    const snapshot = { ...savedKit(), version: 3 }
    const { data, restore } = await setup(snapshot)
    await restore(fakeOutput())
    expect(await createBrandKitStore(data).get(snapshot.id)).toMatchObject({ version: 4 })
  })
  it('throws for an output that is not a brand kit', async () => {
    const { restore } = await setup(savedKit())
    await expect(restore(fakeOutput('image'))).rejects.toThrow(/brand-kit/)
  })
})

describe('AC-44 brandSummary adapter for the bearings (W1)', () => {
  it('returns the kit text, or undefined when the kit is gone', async () => {
    const data = await mkdtemp(join(tmpdir(), 'mw-data-'))
    const kit = await createBrandKitStore(data).create(draftKit())
    const summary = brandSummary(data)
    expect(await summary(kit.id)).toContain('Acme')
    expect(await summary(randomUUID())).toBeUndefined()
  })
})

describe('AC-46 brandVoice adapter for audio tools (W6)', () => {
  it('returns the kit voice, or undefined when the kit has none or is gone', async () => {
    const data = await mkdtemp(join(tmpdir(), 'mw-data-'))
    const store = createBrandKitStore(data)
    const voice = { kind: 'preset', id: 'af_heart', speed: 1.1 } as const
    const voiced = await store.create(draftKit({ voice }))
    const silent = await store.create(draftKit())
    const get = brandVoice(data)
    expect(await get(voiced.id)).toEqual(voice)
    expect(await get(silent.id)).toBeUndefined()
    expect(await get(randomUUID())).toBeUndefined()
  })
})
