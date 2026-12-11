import { describe, expect, it, vi } from 'vitest'
import type { ChatService } from '../../../sessions/chat/service'
import { chatHandlers } from './chat'
import { ID, ipcFor } from './ipc-kit'

function setup() {
  const service: ChatService = {
    open: vi.fn(async () => ({ blocks: [], lastSeq: 0, queue: [], isRunning: false })),
    send: vi.fn(async () => undefined),
    cancelQueued: vi.fn(async () => undefined),
    cancel: vi.fn(async () => undefined),
    retry: vi.fn(async () => undefined),
  }
  return { service, invoke: ipcFor(chatHandlers(service)) }
}

describe('chat IPC handlers', () => {
  it('open returns the chat state of the session', async () => {
    const { invoke, service } = setup()
    expect(await invoke('chat:open', { id: ID })).toEqual({
      blocks: [],
      lastSeq: 0,
      queue: [],
      isRunning: false,
    })
    expect(service.open).toHaveBeenCalledWith(ID)
  })

  it('send defaults the mode to queue and passes the message through', async () => {
    const { invoke, service } = setup()
    await invoke('chat:send', { id: ID, message: { kind: 'text', text: 'Hi' } })
    expect(service.send).toHaveBeenCalledWith(ID, { kind: 'text', text: 'Hi' }, 'queue')
    await invoke('chat:send', { id: ID, message: { kind: 'text', text: 'Now' }, mode: 'interrupt' })
    expect(service.send).toHaveBeenLastCalledWith(ID, { kind: 'text', text: 'Now' }, 'interrupt')
  })

  it('cancelQueued, cancel and retry call the service', async () => {
    const { invoke, service } = setup()
    await invoke('chat:cancelQueued', { id: ID, queuedId: 'q1' })
    await invoke('chat:cancel', { id: ID })
    await invoke('chat:retry', { id: ID })
    expect(service.cancelQueued).toHaveBeenCalledWith(ID, 'q1')
    expect(service.cancel).toHaveBeenCalledWith(ID)
    expect(service.retry).toHaveBeenCalledWith(ID)
  })

  it.each([
    ['chat:open', { id: 'not-a-uuid' }],
    ['chat:send', { id: ID, message: { kind: 'shout', text: 'x' } }],
    ['chat:send', { id: ID, message: { kind: 'text', text: 'x' }, mode: 'now' }],
    ['chat:cancelQueued', { id: ID, queuedId: '' }],
    ['chat:cancel', {}],
    ['chat:retry', undefined],
  ])('%s rejects bad input %j before the service runs', async (channel, bad) => {
    const { invoke, service } = setup()
    await expect(invoke(channel, bad)).rejects.toThrow(/Invalid input/)
    for (const fn of Object.values(service)) expect(fn).not.toHaveBeenCalled()
  })
})
