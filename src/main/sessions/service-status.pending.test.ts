import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { fakeBus, fakeJobs, fakeTrash, fakeTurns, job, tmpData } from './fakes'
import { createSessionService } from './service'
import { createSessionStore, type SessionStore } from './store'
import { createTabsService } from './tabs-service'
import { SessionErrors } from './types'

let data: string
let store: SessionStore
let bus: ReturnType<typeof fakeBus>
let turns: ReturnType<typeof fakeTurns>
let running: Set<string>
let jobs: ReturnType<typeof fakeJobs>
let trash: ReturnType<typeof fakeTrash>
const make = () => {
  const tabs = createTabsService({
    store,
    markRead: (id) => service.markRead(id),
    changed: bus.sessionsChanged,
  })
  const service = createSessionService({ dataDir: data, store, tabs, turns, jobs, trash, bus })
  return { service, tabs }
}
beforeEach(async () => {
  data = await tmpData()
  store = createSessionStore(data)
  bus = fakeBus()
  running = new Set()
  turns = fakeTurns(running)
  jobs = fakeJobs([])
  trash = fakeTrash()
})

describe('AC-5 rename', () => {
  it('AC-5 trims, saves, bumps updatedAt and pushes sessions:changed', async () => {
    const a = await store.create('A')
    const r = await make().service.rename(a.id, '  Launch  ')
    expect(r.title).toBe('Launch')
    expect(r.updatedAt >= a.updatedAt).toBe(true)
    expect((await store.get(a.id))?.title).toBe('Launch')
    expect(bus.changed).toBe(1)
  })
  it('AC-5 refuses an unknown session', async () => {
    await expect(make().service.rename(crypto.randomUUID(), 'X')).rejects.toThrow(
      SessionErrors.missing,
    )
  })
})

describe('AC-6 delete', () => {
  it('AC-6 stops the running turn and unfinished jobs, closes the tab, moves the folder to the trash', async () => {
    const { service, tabs } = make()
    const { session } = await service.create({})
    running.add(session.id)
    const live = job({ sessionId: session.id })
    const finished = job({ sessionId: session.id, status: 'done' })
    jobs = fakeJobs([live, finished, job({ sessionId: crypto.randomUUID() })])
    const fresh = make().service
    await fresh.delete(session.id)
    expect(turns.calls.filter((c) => c.sessionId === session.id).map((c) => c.op)).toEqual([
      'cancel',
      'idle',
    ])
    expect(jobs.cancelled).toEqual([live.id])
    expect((await tabs.read()).open).not.toContain(session.id)
    expect(trash.items).toEqual([
      { path: join(data, 'sessions', session.id), kind: 'session', title: session.title },
    ])
    expect(bus.changed).toBeGreaterThan(0)
  })
})

describe('AC-7 markRead', () => {
  it('AC-7 clears unread and pushes sessions:changed', async () => {
    const a = await store.create('A')
    await store.update(a.id, { unread: true })
    await make().service.markRead(a.id)
    expect((await store.get(a.id))?.unread).toBe(false)
    expect(bus.changed).toBe(1)
  })
  it('AC-7 writes nothing when already read', async () => {
    const a = await store.create('A')
    await make().service.markRead(a.id)
    expect((await store.get(a.id))?.updatedAt).toBe(a.updatedAt)
    expect(bus.changed).toBe(0)
  })
})

describe('AC-8 report status', () => {
  it('AC-8 saves the status, pushes a status event and sessions:changed, marks unread off-tab', async () => {
    const a = await store.create('A')
    const s = await make().service.report(a.id, {
      type: 'turn-ended',
      needsUser: false,
      waitingOnJobs: false,
    })
    expect(s).toMatchObject({ status: 'done', unread: true })
    expect((await store.get(a.id))?.status).toBe('done')
    expect(bus.events).toEqual([
      expect.objectContaining({ sessionId: a.id, type: 'status', status: 'done' }),
    ])
    expect(bus.changed).toBe(1)
  })
  it('AC-8 the active tab does not become unread', async () => {
    const { service } = make()
    const { session } = await service.create({})
    const s = await service.report(session.id, { type: 'turn-failed' })
    expect(s).toMatchObject({ status: 'failed', unread: false })
  })
})
