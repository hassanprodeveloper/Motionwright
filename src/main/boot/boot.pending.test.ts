import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { job, tmpData } from '../sessions/fakes'
import { createSessionStore, type SessionStore } from '../sessions/store'
import { bootHarness } from './index'
import { LEGACY_FOLDERS, WIPE_MARKER, wipeLegacyData } from './legacy-wipe'
import { pruneStaleTabs } from './prune-tabs'
import { resetStaleSessions } from './stale'

const noJobs = { get: async () => undefined }
let data: string
let store: SessionStore
const exists = (p: string) =>
  stat(p).then(
    () => true,
    () => false,
  )
beforeEach(async () => {
  data = await tmpData()
  store = createSessionStore(data)
})

describe('AC-16 stale status', () => {
  it('AC-16 resets working sessions to idle without moving updatedAt, and leaves the rest', async () => {
    const w = await store.create('W')
    const d = await store.create('D')
    const before = await store.update(w.id, { status: 'working' })
    await store.update(d.id, { status: 'done', unread: true })
    expect(await resetStaleSessions(store, noJobs)).toEqual([w.id])
    expect(await store.get(w.id)).toMatchObject({ status: 'idle', updatedAt: before.updatedAt })
    expect(await store.get(d.id)).toMatchObject({ status: 'done', unread: true })
  })
  it('AC-16 keeps working while a waited-on job is still queued', async () => {
    const w = await store.create('W')
    const queued = job({ sessionId: w.id, status: 'queued' })
    const ended = job({ sessionId: w.id, status: 'interrupted' })
    await store.update(w.id, {
      status: 'working',
      state: { brief: '', plan: [], notes: [], loadedTools: [], waitingOn: [queued.id, ended.id] },
    })
    const jobs = { get: async (id: string) => [queued, ended].find((j) => j.id === id) }
    expect(await resetStaleSessions(store, jobs)).toEqual([])
    expect((await store.get(w.id))?.status).toBe('working')
  })
})

describe('AC-17 legacy wipe', () => {
  it("AC-17 deletes the old folders once, keeps sessions/ and W5's kits/, writes the marker", async () => {
    for (const f of LEGACY_FOLDERS) {
      await mkdir(join(data, f, 'x'), { recursive: true })
      await writeFile(join(data, f, 'x', 'a.json'), '{}')
    }
    await mkdir(join(data, 'sessions'), { recursive: true })
    await mkdir(join(data, 'kits'), { recursive: true })
    await writeFile(join(data, 'kits', 'k.json'), '{}')
    expect(await wipeLegacyData(data)).toBe(true)
    expect(await exists(join(data, 'kits', 'k.json'))).toBe(true)
    for (const f of LEGACY_FOLDERS) expect(await exists(join(data, f))).toBe(false)
    expect(await exists(join(data, 'sessions'))).toBe(true)
    expect((await readFile(join(data, WIPE_MARKER), 'utf8')).length).toBeGreaterThan(0)
  })
  it('AC-17 never runs again once the marker exists', async () => {
    expect(await wipeLegacyData(data)).toBe(true)
    await mkdir(join(data, 'generations'), { recursive: true })
    expect(await wipeLegacyData(data)).toBe(false)
    expect(await exists(join(data, 'generations'))).toBe(true)
  })
})

describe('AC-18 prune tabs at boot', () => {
  it('AC-18 drops tabs of deleted sessions', async () => {
    const a = await store.create('A')
    const gone = crypto.randomUUID()
    await store.writeTabs({ open: [a.id, gone], active: gone })
    await pruneStaleTabs(store)
    expect(await store.readTabs()).toEqual({ open: [a.id], active: a.id })
  })
  it('AC-16..18 bootHarness runs wipe, reset and prune and reports', async () => {
    const w = await store.create('W')
    await store.update(w.id, { status: 'working' })
    expect(await bootHarness(data, store, noJobs)).toEqual({ wiped: true, resetIds: [w.id] })
  })
})
