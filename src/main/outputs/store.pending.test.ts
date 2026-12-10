import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Output } from '@shared/outputs'
import { createTrash } from '../assets/trash/store'
import { SID, SID2, exists, makeKit, readJson, type Kit } from '../assets/test-kit'
import { createOutputStore } from './store'

let kit: Kit
beforeEach(async () => {
  kit = await makeKit()
})
afterEach(() => kit.cleanup())

const storeOf = () => createOutputStore({ ...kit, trash: createTrash(kit) })
const dirOf = (sid: string, oid: string) => join(kit.dataDir, 'sessions', sid, 'outputs', oid)

async function withVersions(n: number, sid = SID) {
  const store = storeOf()
  kit.tick(1000)
  let out = await store.create({
    sessionId: sid,
    kind: 'image',
    title: 'Thumb',
    files: [await kit.source('t1.png')],
  })
  for (let i = 2; i <= n; i++) {
    kit.tick(1000)
    out = await store.addVersion({ sessionId: sid, outputId: out.id }, [
      await kit.source(`t${i}.png`),
    ])
  }
  return { store, out }
}

describe('AC-1 create copies the first files into v1 and saves output.json', () => {
  it('writes output.json and v1/<file>, leaving the source in place', async () => {
    const { out } = await withVersions(1)
    const dir = dirOf(SID, out.id)
    expect(Output.parse(await readJson(join(dir, 'output.json')))).toEqual(out)
    expect([out.current, out.lastVersion]).toEqual(['v1', 1])
    expect(out.versions[0]?.files).toEqual(['v1/t1.png'])
    expect(await readFile(join(dir, 'v1', 't1.png'), 'utf8')).toBe('content of t1.png')
    expect(await exists(join(kit.srcDir, 't1.png'))).toBe(true)
  })
})

describe('AC-2 a revision adds the next version and makes it current', () => {
  it('keeps v1, makes v2 current, saves meta and moves updatedAt', async () => {
    const { store, out: v1 } = await withVersions(1)
    kit.tick(5000)
    const ref = { sessionId: SID, outputId: v1.id }
    const meta = { width: 1280, height: 720, note: 'Bigger title' }
    const v2 = await store.addVersion(ref, [await kit.source('b.png')], meta)
    expect(v2.current).toBe('v2')
    expect(v2.versions.map((v) => v.id)).toEqual(['v1', 'v2'])
    expect(v2.versions[1]).toMatchObject({ width: 1280, height: 720, note: 'Bigger title' })
    const v3 = await store.addVersion(ref, [await kit.source('c.png')], {
      source: ['work/poster.html'],
    })
    expect(v3.versions[2]?.source).toEqual(['work/poster.html'])
    expect(Date.parse(v2.updatedAt)).toBeGreaterThan(Date.parse(v1.updatedAt))
  })
})

describe('AC-3 get and list read outputs back', () => {
  it('get returns the output; an unknown id gives undefined', async () => {
    const { store, out } = await withVersions(1)
    expect(await store.get(SID, out.id)).toEqual(out)
    expect(await store.get(SID, '99999999-9999-4999-8999-999999999999')).toBeUndefined()
  })

  it('list filters by session, lists all sessions newest first and skips a corrupt file', async () => {
    const a = await withVersions(1, SID)
    const b = await withVersions(1, SID2)
    const bad = dirOf(SID, '33333333-3333-4333-8333-333333333333')
    await mkdir(bad, { recursive: true })
    await writeFile(join(bad, 'output.json'), '{ not json')
    expect((await a.store.list(SID)).map((o) => o.id)).toEqual([a.out.id])
    expect((await a.store.list()).map((o) => o.id)).toEqual([b.out.id, a.out.id])
  })
})

describe('AC-4 rollback makes an older version current and trashes the newer ones', () => {
  it('moves v2 and v3 to one trash item and never reuses their numbers', async () => {
    const { store, out } = await withVersions(3)
    const back = await store.rollback(SID, out.id, 'v1')
    expect(back.current).toBe('v1')
    expect(back.versions.map((v) => v.id)).toEqual(['v1'])
    expect(await exists(join(dirOf(SID, out.id), 'v2'))).toBe(false)
    const trashed = await createTrash(kit).list()
    expect(trashed).toMatchObject([{ kind: 'versions' }])
    const next = await store.addVersion({ sessionId: SID, outputId: out.id }, [
      await kit.source('n.png'),
    ])
    expect(next.current).toBe('v4')
  })

  it('after a rollback and an emptied trash the next version is lastVersion + 1', async () => {
    const { store, out } = await withVersions(3)
    expect((await store.rollback(SID, out.id, 'v1')).lastVersion).toBe(3)
    await createTrash(kit).empty()
    const ref = { sessionId: SID, outputId: out.id }
    const next = await store.addVersion(ref, [await kit.source('n.png')])
    expect([next.current, next.lastVersion]).toEqual(['v4', 4])
    expect(next.versions.map((v) => v.id)).toEqual(['v1', 'v4'])
  })

  it('refuses the current or an unknown version with a plain reason', async () => {
    const { store, out } = await withVersions(2)
    await expect(store.rollback(SID, out.id, 'v2')).rejects.toThrow(/already current/i)
    await expect(store.rollback(SID, out.id, 'v9')).rejects.toThrow(/does not exist/i)
  })
})
describe('AC-5 absolutePath stays inside the output folder', () => {
  it('resolves a version file and refuses paths that could leave the folder', async () => {
    const { store, out } = await withVersions(1)
    const inside = join(dirOf(SID, out.id), 'v1', 't1.png')
    expect(store.absolutePath(SID, out.id, 'v1/t1.png')).toBe(inside)
    for (const bad of ['../x', 'v1/../../x', '/etc/passwd', 'C:\\x', 'v1\\..\\x', '', 'v1/./a'])
      expect(() => store.absolutePath(SID, out.id, bad)).toThrow(/not a file of this output/i)
  })
})
describe('AC-6 a failed version leaves nothing behind', () => {
  it('refuses a missing source file and keeps the output as it was', async () => {
    const { store, out } = await withVersions(1)
    await expect(
      store.addVersion({ sessionId: SID, outputId: out.id }, [join(kit.srcDir, 'missing.png')]),
    ).rejects.toThrow(/could not be read|does not exist/i)
    expect(await exists(join(dirOf(SID, out.id), 'v2'))).toBe(false)
    expect((await store.get(SID, out.id))?.current).toBe('v1')
  })

  it('create with a missing file writes no output folder', async () => {
    const store = storeOf()
    const missing = join(kit.srcDir, 'missing.png')
    await expect(
      store.create({ sessionId: SID2, kind: 'image', title: 'X', files: [missing] }),
    ).rejects.toThrow(/could not be read/i)
    expect(await store.list(SID2)).toEqual([])
  })
})
