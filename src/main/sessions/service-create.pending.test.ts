import { beforeEach, describe, expect, it } from 'vitest'
import { MAX_TABS, NEW_SESSION_TITLE } from '@shared/sessions'
import { fakeBus, fakeJobs, fakeTrash, fakeTurns, tmpData } from './fakes'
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

describe('AC-1 list', () => {
  it('AC-1 lists every session as a summary, newest activity (updatedAt) first', async () => {
    const a = await store.create('A')
    const b = await store.create('B')
    await new Promise((r) => setTimeout(r, 5))
    await store.update(a.id, { status: 'done' })
    const list = await make().service.list()
    expect(list.map((s) => s.id)).toEqual([a.id, b.id])
    expect(Object.keys(list[0] ?? {}).sort()).toEqual([
      'id',
      'status',
      'title',
      'unread',
      'updatedAt',
    ])
  })
})

describe('AC-2..AC-4 create', () => {
  it('AC-2 without a message: "New chat", idle, active tab, sessions:changed, no turn', async () => {
    const { service, tabs } = make()
    const { session, tabs: res } = await service.create({})
    expect(session).toMatchObject({ title: NEW_SESSION_TITLE, status: 'idle', unread: false })
    expect(res).toEqual({ kind: 'ok', tabs: { open: [session.id], active: session.id } })
    expect(await tabs.read()).toEqual(res.tabs)
    expect(bus.changed).toBeGreaterThan(0)
    expect(turns.calls).toEqual([])
  })
  it('AC-3 with a text message: titled from it and sent as the first turn', async () => {
    const mention = { id: 'el1', kind: 'image' as const, name: 'logo' }
    const { session } = await make().service.create({
      message: { kind: 'text', text: 'Thumbnail for my launch video @logo', mentions: [mention] },
    })
    expect(session.title).toBe('Thumbnail for my launch video @logo')
    expect(turns.calls).toEqual([
      {
        op: 'send',
        sessionId: session.id,
        args: [
          { text: 'Thumbnail for my launch video @logo', imageIds: [], mentions: [mention] },
          'queue',
        ],
      },
    ])
  })
  it('AC-3 a full tab strip still creates the session and returns tab-limit', async () => {
    const { service, tabs } = make()
    for (let i = 0; i < MAX_TABS; i++) await service.create({})
    const { session, tabs: res } = await service.create({})
    expect(res).toMatchObject({ kind: 'tab-limit', requested: session.id })
    expect((await tabs.read()).open).not.toContain(session.id)
  })
  it('AC-4 a non-text first message is refused and nothing is created', async () => {
    const { service } = make()
    await expect(
      service.create({ message: { kind: 'plan-decision', planId: 'p', decision: 'approved' } }),
    ).rejects.toThrow(SessionErrors.firstMessageKind)
    expect(await store.list()).toEqual([])
  })
})
