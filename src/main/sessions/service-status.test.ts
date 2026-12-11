import { stat } from 'node:fs/promises'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { job, tmpData } from './fakes'
import { serviceRig } from './fakes-service'
import { SessionErrors } from './types'

let data: string
let rig: ReturnType<typeof serviceRig>
beforeEach(async () => {
  data = await tmpData()
  rig = serviceRig(data)
})

describe('AC-5 rename', () => {
  it('AC-5 trims, saves, bumps updatedAt and pushes sessions:changed', async () => {
    const a = await rig.store.create('A')
    const r = await rig.service.rename(a.id, '  Launch  ')
    expect(r.title).toBe('Launch')
    expect(r.updatedAt > a.updatedAt).toBe(true)
    expect((await rig.store.get(a.id))?.title).toBe('Launch')
    expect(rig.bus.changed).toBe(1)
  })
  it('AC-5 refuses an unknown session', async () => {
    await expect(rig.service.rename(crypto.randomUUID(), 'X')).rejects.toThrow(
      SessionErrors.missing,
    )
  })
})

describe('AC-6 delete', () => {
  it('AC-6 clears waitingOn, cancels turn and jobs, waits idle, then moves the folder to the trash', async () => {
    const seed = serviceRig(data)
    const { session } = await seed.service.create({})
    await seed.store.update(session.id, {
      state: { brief: '', plan: [], notes: [], loadedTools: [], waitingOn: [crypto.randomUUID()] },
    })
    const live = job({ sessionId: session.id })
    const finished = job({ sessionId: session.id, status: 'done' })
    rig = serviceRig(data, [live, finished, job({ sessionId: crypto.randomUUID() })])
    rig.running.add(session.id)
    await rig.service.delete(session.id)
    expect(rig.ops.filter((o) => o !== 'store.update:unread')).toEqual([
      'store.update:state',
      'waitingOn=0',
      'turns.cancel',
      'jobs.cancel',
      'turns.idle',
      'tabs.write',
      'trash.put',
    ])
    expect(rig.jobs.cancelled).toEqual([live.id])
    expect((await rig.tabs.read()).open).not.toContain(session.id)
    expect(rig.trash.items).toEqual([
      { path: join(data, 'sessions', session.id), kind: 'session', title: session.title },
    ])
    await expect(stat(join(data, 'sessions', session.id))).rejects.toThrow()
    expect((await stat(join(data, '.fake-trash', session.id))).isDirectory()).toBe(true)
    expect(rig.bus.changed).toBeGreaterThan(0)
  })
  it('AC-6 an idle session without jobs is trashed the same way', async () => {
    const a = await rig.store.create('A')
    await rig.service.delete(a.id)
    expect(rig.jobs.cancelled).toEqual([])
    expect(rig.trash.items.map((i) => i.kind)).toEqual(['session'])
    expect(rig.ops.at(-1)).toBe('trash.put')
    await expect(stat(join(data, 'sessions', a.id))).rejects.toThrow()
  })
  it('AC-6 refuses an unknown session', async () => {
    await expect(rig.service.delete(crypto.randomUUID())).rejects.toThrow(SessionErrors.missing)
    expect(rig.trash.items).toEqual([])
  })
})

describe('AC-7 markRead', () => {
  it('AC-7 clears unread without moving updatedAt and pushes sessions:changed', async () => {
    const a = await rig.store.create('A')
    const u = await rig.store.update(a.id, { unread: true })
    await rig.service.markRead(a.id)
    expect(await rig.store.get(a.id)).toMatchObject({ unread: false, updatedAt: u.updatedAt })
    expect(rig.bus.changed).toBe(1)
  })
  it('AC-7 writes nothing when already read', async () => {
    const a = await rig.store.create('A')
    await rig.service.markRead(a.id)
    expect(rig.ops).toEqual([])
    expect(rig.bus.changed).toBe(0)
  })
})
