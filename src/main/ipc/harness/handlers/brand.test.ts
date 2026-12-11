import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, rename } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { brandContract } from '@shared/ipc/harness/contract-brand'
import { createDraftStore } from '../../../tools/packs/brand-kit/drafts'
import { createBrandKitStore, kitsDir } from '../../../tools/packs/brand-kit/store'
import { draftKit } from '../../../verify/testing/fixtures'
import { brandHandlers } from './brand'

/** A Trash that moves files into a temp folder and records each put. */
async function fakeTrash() {
  const dir = await mkdtemp(join(tmpdir(), 'mw-trash-'))
  const puts: { path: string; meta: { kind: string; title: string } }[] = []
  return {
    puts,
    put: async (path: string, meta: { kind: string; title: string }) => {
      await mkdir(dir, { recursive: true })
      await rename(path, join(dir, basename(path)))
      puts.push({ path, meta })
      return randomUUID()
    },
  }
}

const fakeUse = async () => ({ ok: true, message: 'ok', saved: false })
const fakeKitFont = { setKitFont: async () => ({ ok: true, message: 'ok' }), addKitFontFile: async () => null }

describe('AC-27 brand viewer IPC handlers', () => {
  it('list, get and delete go through the store and match the contract', async () => {
    const dataDir = await mkdtemp(join(tmpdir(), 'mw-data-'))
    const store = createBrandKitStore(dataDir)
    const kit = await store.create(draftKit())
    const trash = await fakeTrash()
    const h = brandHandlers({
      store,
      dataDir,
      trash,
      drafts: createDraftStore(dataDir),
      usePalette: fakeUse,
      ...fakeKitFont,
    })
    const list = brandContract['brand:list'].output.parse(await h['brand:list']())
    expect(list).toEqual([expect.objectContaining({ id: kit.id, name: 'Acme' })])
    const got = brandContract['brand:get'].output.parse(await h['brand:get']({ id: kit.id }))
    expect(got).toEqual(kit)
    expect(await h['brand:get']({ id: randomUUID() })).toBeNull()
  })
  it('delete moves the kit file to the Trash as kind brand-kit', async () => {
    const dataDir = await mkdtemp(join(tmpdir(), 'mw-data-'))
    const store = createBrandKitStore(dataDir)
    const kit = await store.create(draftKit())
    const trash = await fakeTrash()
    const h = brandHandlers({
      store,
      dataDir,
      trash,
      drafts: createDraftStore(dataDir),
      usePalette: fakeUse,
      ...fakeKitFont,
    })
    expect(await h['brand:delete']({ id: kit.id })).toEqual({ deleted: true })
    const file = join(kitsDir(dataDir), `${kit.id}.json`)
    expect(trash.puts).toEqual([{ path: file, meta: { kind: 'brand-kit', title: 'Acme' } }])
    expect(existsSync(file)).toBe(false)
    expect(await h['brand:delete']({ id: kit.id })).toEqual({ deleted: false })
    expect(trash.puts).toHaveLength(1)
  })
  it('lists drafts with the kits, newest first, and the draft row names its chat (spec 057 AC-9)', async () => {
    const dataDir = await mkdtemp(join(tmpdir(), 'mw-data-'))
    const store = createBrandKitStore(dataDir)
    const drafts = createDraftStore(dataDir)
    await store.create(draftKit())
    const sessionId = randomUUID()
    const at = new Date(Date.now() + 5000).toISOString()
    await drafts.save({
      id: randomUUID(),
      status: 'draft',
      name: 'Sunrise',
      palette: [],
      fonts: {},
      tone: '',
      sourceSessionId: sessionId,
      createdAt: at,
      updatedAt: at,
    })
    const h = brandHandlers({
      store,
      dataDir,
      trash: await fakeTrash(),
      drafts,
      usePalette: fakeUse,
      ...fakeKitFont,
    })
    const list = brandContract['brand:list'].output.parse(await h['brand:list']())
    expect(list.map((r) => [r.name, r.status])).toEqual([
      ['Sunrise', 'draft'],
      ['Acme', 'saved'],
    ])
    expect(list[0]?.sessionId).toBe(sessionId)
  })
})

describe('spec 057 AC-8 saved kit font IPC', () => {
  it('brand:setKitFont and brand:addKitFontFile pass their input to the choices and match the contract', async () => {
    const dataDir = await mkdtemp(join(tmpdir(), 'mw-data-'))
    const calls: unknown[] = []
    const h = brandHandlers({
      store: createBrandKitStore(dataDir),
      dataDir,
      trash: await fakeTrash(),
      drafts: createDraftStore(dataDir),
      usePalette: fakeUse,
      setKitFont: async (...args) => {
        calls.push(args)
        return { ok: false, message: 'nope' }
      },
      addKitFontFile: async () => null,
    })
    const kitId = randomUUID()
    const input = brandContract['brand:setKitFont'].input.parse({
      kitId,
      role: 'body',
      family: 'Lora',
    })
    const out = await h['brand:setKitFont'](input)
    expect(brandContract['brand:setKitFont'].output.parse(out).ok).toBe(false)
    expect(calls).toEqual([[kitId, 'body', 'Lora']])
    expect(await h['brand:addKitFontFile']({ kitId, role: 'heading' })).toBeNull()
  })
})
