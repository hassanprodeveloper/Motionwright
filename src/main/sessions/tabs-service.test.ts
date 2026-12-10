import { beforeEach, describe, expect, it } from 'vitest'
import { tmpData } from './fakes'
import { createSessionStore, type SessionStore } from './store'
import { createTabsService } from './tabs-service'
import { SessionErrors } from './types'

let data: string
let store: SessionStore
let read: string[]
let changed: number
const service = () =>
  createTabsService({
    store,
    markRead: async (id) => void read.push(id),
    changed: () => void changed++,
  })
beforeEach(async () => {
  data = await tmpData()
  store = createSessionStore(data)
  read = []
  changed = 0
})

describe('AC-14 activate', () => {
  it('AC-14 activates an open tab, marks its session read and pushes sessions:changed', async () => {
    const a = await store.create('A')
    const b = await store.create('B')
    const tabs = service()
    await tabs.open(a.id)
    await tabs.open(b.id)
    expect(await tabs.activate(a.id)).toEqual({ open: [a.id, b.id], active: a.id })
    expect(read).toContain(a.id)
    expect(changed).toBeGreaterThan(0)
  })
  it('AC-14 refuses a tab that is not open', async () => {
    const a = await store.create('A')
    await expect(service().activate(a.id)).rejects.toThrow(SessionErrors.tabNotOpen)
  })
})

describe('AC-15 persistence', () => {
  it('AC-15 tabs survive a restart (a new service reads the same file)', async () => {
    const a = await store.create('A')
    const b = await store.create('B')
    const first = service()
    await first.open(a.id)
    await first.open(b.id)
    await first.reorder([b.id, a.id])
    const again = createTabsService({
      store: createSessionStore(data),
      markRead: async () => {},
      changed: () => {},
    })
    expect(await again.read()).toEqual({ open: [b.id, a.id], active: b.id })
  })
  it('AC-15 refuses to open a session that does not exist', async () => {
    await expect(service().open(crypto.randomUUID())).rejects.toThrow(SessionErrors.missing)
  })
  it('AC-15 close is saved', async () => {
    const a = await store.create('A')
    const tabs = service()
    await tabs.open(a.id)
    await tabs.close(a.id)
    expect(await store.readTabs()).toEqual({ open: [], active: null })
  })
})
