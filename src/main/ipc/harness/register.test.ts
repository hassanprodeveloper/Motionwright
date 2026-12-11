import { describe, expect, it } from 'vitest'
import { appContract } from '@shared/ipc/harness/contract-app'
import { chatContract } from '@shared/ipc/harness/contract-chat'
import { sessionsContract } from '@shared/ipc/harness/contract-sessions'
import { appHandlers } from './handlers/app'
import {
  NotBuiltYetError,
  registerHarnessIpc,
  type HarnessHandlers,
  type IpcMainLike,
} from './register'
import type { AppSettingsService } from '../../boot/app-settings'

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

describe('IPC sender check (security review L5)', () => {
  it('rejects calls from a frame the check does not trust and accepts the app frame', async () => {
    const map = new Map<string, Listener>()
    const ipc: IpcMainLike = { handle: (c, l) => void map.set(c, l) }
    const handlers = { 'sessions:tabs': async () => ({ open: [], active: null }) }
    registerHarnessIpc(ipc, sessionsContract, handlers, (u) => u === 'app://ok')
    const call = (url?: string): Promise<unknown> =>
      map.get('sessions:tabs')!(url === undefined ? {} : { senderFrame: { url } }, undefined)
    await expect(call('https://evil.example/')).rejects.toThrow(/Untrusted/)
    await expect(call()).rejects.toThrow(/Untrusted/)
    await expect(call('app://ok')).resolves.toBeDefined()
  })
})

describe('AC-29 IPC validation', () => {
  it('AC-29 a bad input rejects before the handler runs', async () => {
    const ipc = fakeIpc()
    let ran = false
    const handlers: Partial<HarnessHandlers> = {
      'sessions:rename': async () => ((ran = true), never()),
    }
    registerHarnessIpc(ipc, contract, handlers)
    await expect(ipc.call('sessions:rename', { id: 'nope', title: '' })).rejects.toThrow(
      'Invalid input for sessions:rename',
    )
    expect(ran).toBe(false)
  })
  it('AC-29 the output is parsed: an invalid result rejects', async () => {
    const ipc = fakeIpc()
    registerHarnessIpc(ipc, contract, { 'sessions:tabs': async () => ({ open: [], active: 'x' }) })
    await expect(ipc.call('sessions:tabs', undefined)).rejects.toThrow(
      'Invalid output from sessions:tabs',
    )
  })
  it('AC-29 defaults are applied (chat:send mode defaults to queue)', async () => {
    const ipc = fakeIpc()
    const seen: string[] = []
    registerHarnessIpc(ipc, contract, { 'chat:send': async ({ mode }) => void seen.push(mode) })
    await ipc.call('chat:send', { id: crypto.randomUUID(), message: { kind: 'text', text: 'hi' } })
    expect(seen).toEqual(['queue'])
  })
})

describe('Phase 0 not-built filler', () => {
  it('registers every contract channel; one without a handler rejects with NotBuiltYetError', async () => {
    const ipc = fakeIpc()
    registerHarnessIpc(ipc, contract, {})
    const call = ipc.call('sessions:list', undefined)
    await expect(call).rejects.toBeInstanceOf(NotBuiltYetError)
    await expect(ipc.call('sessions:list', undefined)).rejects.toThrow(
      'Not built yet: sessions:list',
    )
  })
})

describe('AC-31 app info', () => {
  it('AC-31 app:getInfo returns name, version and platform', async () => {
    const ipc = fakeIpc()
    const settings = {} as AppSettingsService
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
