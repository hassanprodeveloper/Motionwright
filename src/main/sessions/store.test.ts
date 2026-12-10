import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { MAX_TABS } from '@shared/sessions'
import { steppingClock } from './fakes'
import { createSessionStore, type SessionStore } from './store'

let data: string
let store: SessionStore
beforeEach(async () => {
  data = await mkdtemp(join(tmpdir(), 'mw-sess-'))
  store = createSessionStore(data, steppingClock())
})

describe('session store', () => {
  it('creates a session with defaults and an empty chat log', async () => {
    const s = await store.create('Teaser')
    expect(s).toMatchObject({ title: 'Teaser', engine: 'claude-cli', status: 'idle' })
    expect(s.state).toEqual({ brief: '', plan: [], notes: [], loadedTools: [], waitingOn: [] })
    expect(await readFile(join(data, 'sessions', s.id, 'chat.ndjson'), 'utf8')).toBe('')
    expect(await store.get(s.id)).toEqual(s)
  })

  it('lists newest first and returns undefined for unknown ids', async () => {
    const a = await store.create('A')
    const b = await store.create('B')
    expect((await store.list()).map((s) => s.id)).toEqual([b.id, a.id])
    expect(await store.get('00000000-0000-4000-8000-000000000000')).toBeUndefined()
  })

  it('renames with validation and bumps updatedAt', async () => {
    const a = await store.create('A')
    const r = await store.rename(a.id, '  New  ')
    expect(r.title).toBe('New')
    expect(r.updatedAt >= a.updatedAt).toBe(true)
    await expect(store.rename(a.id, '   ')).rejects.toThrow()
  })

  it('updates a patch and deletes the folder', async () => {
    const a = await store.create('A')
    const u = await store.update(a.id, { status: 'working', engineSessionId: 'x' })
    expect(u).toMatchObject({ status: 'working', engineSessionId: 'x', id: a.id })
    await store.delete(a.id)
    expect(await store.get(a.id)).toBeUndefined()
    await expect(store.update(a.id, { status: 'done' })).rejects.toThrow()
  })

  it('reads empty tabs by default and enforces MAX_TABS', async () => {
    expect(await store.readTabs()).toEqual({ open: [], active: null })
    const a = await store.create('A')
    await store.writeTabs({ open: [a.id], active: a.id })
    expect(await store.readTabs()).toEqual({ open: [a.id], active: a.id })
    const many = Array.from({ length: MAX_TABS + 1 }, () => crypto.randomUUID())
    await expect(store.writeTabs({ open: many, active: null })).rejects.toThrow()
  })

  it('AC-9 sorts by last activity: an update moves a session to the top', async () => {
    const a = await store.create('A')
    const b = await store.create('B')
    await store.update(a.id, { status: 'done' })
    expect((await store.list()).map((s) => s.id)).toEqual([a.id, b.id])
  })

  it('AC-9 touch: false keeps updatedAt, so the order does not change', async () => {
    const a = await store.create('A')
    const b = await store.create('B')
    const r = await store.update(a.id, { unread: false }, { touch: false })
    expect(r.updatedAt).toBe(a.updatedAt)
    expect((await store.list()).map((s) => s.id)).toEqual([b.id, a.id])
  })

  it('AC-8 serialises concurrent updates of one session so no field is lost', async () => {
    const a = await store.create('A')
    await Promise.all([
      store.update(a.id, { status: 'working' }),
      store.update(a.id, { engineSessionId: 'e1' }),
      store.update(a.id, { title: 'Renamed' }),
      store.update(a.id, { unread: true }),
    ])
    expect(await store.get(a.id)).toMatchObject({
      status: 'working',
      engineSessionId: 'e1',
      title: 'Renamed',
      unread: true,
    })
  })

  it('AC-8 a failed update does not block the next one', async () => {
    const a = await store.create('A')
    await expect(store.update(a.id, { title: '  ' })).rejects.toThrow()
    expect((await store.update(a.id, { title: 'Ok' })).title).toBe('Ok')
  })

  it('AC-8 the function form runs on the fresh session: a parallel add and remove on waitingOn both survive', async () => {
    const a = await store.create('A')
    const [j1, j2, j3] = [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()]
    const withState = (waitingOn: string[]) => ({ state: { ...a.state, waitingOn } })
    await store.update(a.id, withState([j1, j2]))
    await Promise.all([
      store.update(a.id, (s) => withState([...s.state.waitingOn, j3])),
      store.update(a.id, (s) => withState(s.state.waitingOn.filter((id) => id !== j1))),
    ])
    expect((await store.get(a.id))?.state.waitingOn.sort()).toEqual([j2, j3].sort())
  })
})
