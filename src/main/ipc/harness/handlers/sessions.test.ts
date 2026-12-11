import { describe, expect, it, vi } from 'vitest'
import type { SessionService } from '../../../sessions/service'
import type { TabsService } from '../../../sessions/tabs-service'
import { ID, NOW, ipcFor } from './ipc-kit'
import { sessionHandlers } from './sessions'

const tabs = { open: [ID], active: ID }
const summary = {
  id: ID,
  title: 'Launch',
  status: 'idle',
  unread: false,
  engine: 'claude-cli',
  createdAt: NOW,
  updatedAt: NOW,
}

function setup() {
  const sessions = {
    list: vi.fn(async () => [summary]),
    create: vi.fn(async () => ({ session: summary, tabs: { kind: 'ok', tabs } })),
    get: vi.fn(async () => undefined),
    rename: vi.fn(async () => ({ ...summary, title: 'New' })),
    delete: vi.fn(async () => undefined),
    markRead: vi.fn(async () => undefined),
  }
  const tabsService = {
    read: vi.fn(async () => tabs),
    open: vi.fn(async () => ({ kind: 'ok', tabs })),
    close: vi.fn(async () => tabs),
    reorder: vi.fn(async () => tabs),
    activate: vi.fn(async () => tabs),
  }
  const handlers = sessionHandlers(
    sessions as unknown as SessionService,
    tabsService as unknown as TabsService,
  )
  return { sessions, tabsService, invoke: ipcFor(handlers) }
}

describe('sessions IPC handlers', () => {
  it('list, get (null when unknown) and tabs read from the services', async () => {
    const { invoke, sessions } = setup()
    expect(await invoke('sessions:list')).toHaveLength(1)
    expect(await invoke('sessions:get', { id: ID })).toBeNull()
    expect(sessions.get).toHaveBeenCalledWith(ID)
    expect(await invoke('sessions:tabs')).toEqual(tabs)
  })

  it('create passes the first message, and works without one', async () => {
    const { invoke, sessions } = setup()
    await invoke('sessions:create', { message: { kind: 'text', text: ' Make a video ' } })
    expect(sessions.create).toHaveBeenLastCalledWith({
      message: { kind: 'text', text: 'Make a video' },
    })
    await invoke('sessions:create', {})
    expect(sessions.create).toHaveBeenLastCalledWith({ message: undefined })
  })

  it('rename, delete, markRead and the tab channels call the services', async () => {
    const { invoke, sessions, tabsService } = setup()
    expect(await invoke('sessions:rename', { id: ID, title: 'New' })).toMatchObject({
      title: 'New',
    })
    await invoke('sessions:delete', { id: ID })
    await invoke('sessions:markRead', { id: ID })
    await invoke('sessions:openTab', { id: ID })
    await invoke('sessions:closeTab', { id: ID })
    await invoke('sessions:reorderTabs', { open: [ID] })
    await invoke('sessions:activateTab', { id: ID })
    expect(sessions.rename).toHaveBeenCalledWith(ID, 'New')
    expect(sessions.delete).toHaveBeenCalledWith(ID)
    expect(sessions.markRead).toHaveBeenCalledWith(ID)
    expect(tabsService.open).toHaveBeenCalledWith(ID, undefined)
    expect(tabsService.close).toHaveBeenCalledWith(ID)
    expect(tabsService.reorder).toHaveBeenCalledWith([ID])
    expect(tabsService.activate).toHaveBeenCalledWith(ID)
  })

  it.each([
    ['sessions:create', { message: { kind: 'text', text: '   ' } }],
    ['sessions:create', { message: { kind: 'text', text: 'x', extra: 1 } }],
    ['sessions:get', { id: 'nope' }],
    ['sessions:rename', { id: ID, title: '' }],
    ['sessions:rename', { id: ID, title: 'x'.repeat(500) }],
    ['sessions:delete', {}],
    ['sessions:openTab', { id: ID, closeId: 'x' }],
    ['sessions:reorderTabs', { open: ['x'] }],
    ['sessions:reorderTabs', { open: Array(50).fill(ID) }],
  ])('%s rejects bad input %j before any service runs', async (channel, bad) => {
    const { invoke, sessions, tabsService } = setup()
    await expect(invoke(channel, bad)).rejects.toThrow(/Invalid input/)
    for (const fn of [...Object.values(sessions), ...Object.values(tabsService)])
      expect(fn).not.toHaveBeenCalled()
  })
})
