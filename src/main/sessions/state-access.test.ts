import { beforeEach, describe, expect, it } from 'vitest'
import { steppingClock, tmpData } from './fakes'
import { createSessionAccess } from './state-access'
import { createSessionStore, type SessionStore } from './store'
import { SessionErrors } from './types'

let store: SessionStore
beforeEach(async () => {
  store = createSessionStore(await tmpData(), steppingClock())
})

describe('AC-50 session access for tools', () => {
  it('AC-50 loadSession returns the saved session or undefined', async () => {
    const a = await store.create('A')
    const access = createSessionAccess(store)
    expect(await access.loadSession(a.id)).toEqual(a)
    expect(await access.loadSession(crypto.randomUUID())).toBeUndefined()
  })
  it('AC-50 an object patch replaces only its keys of the fresh state', async () => {
    const a = await store.create('A')
    await store.update(a.id, { state: { ...a.state, notes: ['keep'] } })
    const s = await createSessionAccess(store).updateState(a.id, { brief: 'Launch video' })
    expect(s.state).toMatchObject({ brief: 'Launch video', notes: ['keep'] })
  })
  it('AC-50 parallel function patches on waitingOn and loadedTools all survive', async () => {
    const a = await store.create('A')
    const access = createSessionAccess(store)
    const [j1, j2] = [crypto.randomUUID(), crypto.randomUUID()]
    await Promise.all([
      access.updateState(a.id, (st) => ({ waitingOn: [...st.waitingOn, j1] })),
      access.updateState(a.id, (st) => ({ waitingOn: [...st.waitingOn, j2] })),
      access.updateState(a.id, (st) => ({ loadedTools: [...st.loadedTools, 'video_write'] })),
    ])
    const st = (await store.get(a.id))?.state
    expect(st?.waitingOn.sort()).toEqual([j1, j2].sort())
    expect(st?.loadedTools).toEqual(['video_write'])
  })
  it('AC-50 an unknown session is refused', async () => {
    await expect(
      createSessionAccess(store).updateState(crypto.randomUUID(), { brief: 'x' }),
    ).rejects.toThrow(SessionErrors.missing)
  })
})
