import { describe, expect, it } from 'vitest'
import { appContract } from '@shared/ipc/harness/contract-app'
import { chatContract } from '@shared/ipc/harness/contract-chat'
import { sessionsContract } from '@shared/ipc/harness/contract-sessions'
import { appHandlers } from './handlers/app'
import type { HandlerGroup } from './handlers/index'
import { registerHarnessIpc, type HarnessHandlers, type IpcMainLike } from './register'
import { createAppSettings } from '../../boot/app-settings'

type Listener = (event: unknown, raw: unknown) => Promise<unknown>
const fakeIpc = (): IpcMainLike & { call: (c: string, raw: unknown) => Promise<unknown> } => {
  const map = new Map<string, Listener>()
  return {
    handle: (c, l) => void map.set(c, l),
    call: (c, raw) => {
      const l = map.get(c)
      if (!l) throw new Error(`not registered: ${c}`)
      return l({}, raw)
    },
  }
}
const contract = { ...sessionsContract, ...chatContract, ...appContract }
const info = { name: 'Motionwright', version: '1.0.0', platform: 'darwin' }

describe('AC-29 IPC validation', () => {
  it('AC-29 a bad input rejects before the handler runs', async () => {
    const ipc = fakeIpc()
    let ran = false
    const handlers: Partial<HarnessHandlers> = {
      'sessions:rename': async () => ((ran = true), never()),
    }
    registerHarnessIpc(ipc, contract, handlers)
    await expect(ipc.call('sessions:rename', { id: 'nope', title: '' })).rejects.toThrow()
    expect(ran).toBe(false)
  })
  it('AC-29 the output is parsed: an invalid result rejects', async () => {
    const ipc = fakeIpc()
    registerHarnessIpc(ipc, contract, { 'sessions:tabs': async () => ({ open: [], active: 'x' }) })
    await expect(ipc.call('sessions:tabs', undefined)).rejects.toThrow()
  })
  it('AC-29 defaults are applied (chat:send mode defaults to queue)', async () => {
    const ipc = fakeIpc()
    const seen: string[] = []
    registerHarnessIpc(ipc, contract, { 'chat:send': async ({ mode }) => void seen.push(mode) })
    await ipc.call('chat:send', { id: crypto.randomUUID(), message: { kind: 'text', text: 'hi' } })
    expect(seen).toEqual(['queue'])
  })
})

describe('AC-31 app info', () => {
  it('AC-31 app:getInfo returns name, version and platform', async () => {
    const ipc = fakeIpc()
    const settings = createAppSettings({
      read: async () => ({ researchEnabled: true, maxConcurrentTurns: 3 }),
      write: async () => {},
    })
    registerHarnessIpc(
      ipc,
      contract,
      appHandlers(settings, () => info),
    )
    expect(await ipc.call('app:getInfo', undefined)).toEqual(info)
  })
})

function never(): never {
  throw new Error('handler should not run')
}

describe('AC-29 composition', () => {
  const small = { 'app:getInfo': {}, 'settings:get': {} }
  const getInfo = { 'app:getInfo': () => info } as HandlerGroup
  const getSettings = {
    'settings:get': () => ({ researchEnabled: true, maxConcurrentTurns: 3 }),
  } as HandlerGroup
  it('AC-29 merges groups when every channel is handled once', async () => {
    const { composeHandlers } = await import('./handlers/index')
    expect(Object.keys(composeHandlers(small, [getInfo, getSettings])).sort()).toEqual([
      'app:getInfo',
      'settings:get',
    ])
  })
  it('AC-29 a missing channel throws naming it', async () => {
    const { composeHandlers } = await import('./handlers/index')
    expect(() => composeHandlers(small, [getInfo])).toThrow('settings:get')
  })
  it('AC-29 a channel handled twice throws naming it', async () => {
    const { composeHandlers } = await import('./handlers/index')
    expect(() => composeHandlers(small, [getInfo, getSettings, getInfo])).toThrow('app:getInfo')
  })
  it('AC-29 a handler for an unknown channel throws', async () => {
    const { composeHandlers } = await import('./handlers/index')
    const extra = { 'engine:nope': () => null } as unknown as HandlerGroup
    expect(() => composeHandlers(small, [getInfo, getSettings, extra])).toThrow('engine:nope')
  })
})
