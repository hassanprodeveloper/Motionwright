import { beforeEach, describe, expect, it } from 'vitest'
import { MAX_TABS, NEW_SESSION_TITLE } from '@shared/sessions'
import { tmpData } from './fakes'
import { serviceRig } from './fakes-service'

let rig: ReturnType<typeof serviceRig>
beforeEach(async () => {
  rig = serviceRig(await tmpData())
})

describe('AC-1 list', () => {
  it('AC-1 lists summaries, newest activity (updatedAt) first', async () => {
    const a = await rig.store.create('A')
    const b = await rig.store.create('B')
    await rig.store.update(a.id, { status: 'done' })
    const list = await rig.service.list()
    expect(list.map((s) => s.id)).toEqual([a.id, b.id])
    expect(Object.keys(list[0] ?? {}).sort()).toEqual([
      'id',
      'status',
      'title',
      'unread',
      'updatedAt',
    ])
  })

  it('AC-51 lists only top-level sessions (no parentSessionId)', async () => {
    const top = await rig.store.create('Top')
    const child = await rig.store.create('Child')
    await rig.store.update(child.id, { parentSessionId: top.id, profile: 'researcher' })
    expect((await rig.service.list()).map((s) => s.id)).toEqual([top.id])
  })
})

describe('AC-2..AC-4 create', () => {
  it('AC-2 without a message: "New chat", idle, active tab, sessions:changed, nothing sent', async () => {
    const { session, tabs: res } = await rig.service.create({})
    expect(session).toMatchObject({ title: NEW_SESSION_TITLE, status: 'idle', unread: false })
    expect(res).toEqual({ kind: 'ok', tabs: { open: [session.id], active: session.id } })
    expect(await rig.tabs.read()).toEqual(res.tabs)
    expect(rig.bus.changed).toBeGreaterThan(0)
    expect(rig.sent).toEqual([])
  })
  it('AC-3 a first message titles the session and goes through ChatService.send (queue)', async () => {
    const mention = { id: 'el1', kind: 'image' as const, name: 'logo' }
    const message = {
      kind: 'text' as const,
      text: 'Thumbnail for my launch video @logo',
      mentions: [mention],
    }
    const { session } = await rig.service.create({ message })
    expect(session.title).toBe('Thumbnail for my launch video @logo')
    expect(rig.sent).toEqual([{ id: session.id, message, mode: 'queue' }])
  })
  it('AC-3 a full tab strip still creates the session and returns tab-limit', async () => {
    for (let i = 0; i < MAX_TABS; i++) {
      await rig.service.create({})
    }
    const { session, tabs: res } = await rig.service.create({})
    expect(res).toMatchObject({ kind: 'tab-limit', requested: session.id })
    expect((await rig.tabs.read()).open).not.toContain(session.id)
  })
  it('AC-4 a refused first message leaves no session and no tab', async () => {
    rig.refuse = new Error('A mentioned element no longer exists. Pick it again.')
    const message = {
      kind: 'text' as const,
      text: 'Use @gone',
      mentions: [{ id: 'gone', kind: 'image' as const, name: 'gone' }],
    }
    await expect(rig.service.create({ message })).rejects.toThrow('no longer exists')
    expect(await rig.store.list()).toEqual([])
    expect((await rig.tabs.read()).open).toEqual([])
  })
})
