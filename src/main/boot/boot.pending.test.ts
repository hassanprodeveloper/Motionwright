import { mkdir, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { job, tmpData } from '../sessions/fakes'
import { createSessionStore, type SessionStore } from '../sessions/store'
import { bootHarness } from './index'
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

describe('AC-18 prune tabs at boot', () => {
  it('AC-18 drops tabs of deleted sessions', async () => {
    const a = await store.create('A')
    const gone = crypto.randomUUID()
    await store.writeTabs({ open: [a.id, gone], active: gone })
    await pruneStaleTabs(store)
    expect(await store.readTabs()).toEqual({ open: [a.id], active: a.id })
  })
  it('AC-16/AC-18 bootHarness resets statuses, then prunes tabs, and never wipes', async () => {
    const w = await store.create('W')
    await store.update(w.id, { status: 'working' })
    await store.writeTabs({ open: [w.id, crypto.randomUUID()], active: w.id })
    await mkdir(join(data, 'generations'), { recursive: true })
    expect(await bootHarness(store, noJobs)).toEqual({ resetIds: [w.id] })
    expect(await store.readTabs()).toEqual({ open: [w.id], active: w.id })
    expect(await exists(join(data, 'generations'))).toBe(true)
  })
})
