import { describe, expect, it, vi } from 'vitest'
import type { EngineStatus } from '@shared/ipc/harness/contract-engine'
import type { EngineSetup } from '../../../engine/setup'
import { engineHandlers } from './engine'
import { ipcFor } from './ipc-kit'

const ready: EngineStatus = {
  state: 'ready',
  version: '2.1.0',
  path: '/usr/bin/claude',
  checkedAt: '2026-12-11T10:00:00.000Z',
}

function setup(over: Partial<EngineSetup> = {}) {
  const service: EngineSetup = {
    info: vi.fn(() => ({
      id: 'claude-cli' as const,
      label: 'Claude CLI',
      resume: true,
      images: true,
    })),
    getStatus: vi.fn(async () => ready),
    recheck: vi.fn(async () => ready),
    login: vi.fn(async () => ready),
    install: vi.fn(async () => ready),
    update: vi.fn(async () => ready),
    getUsage: vi.fn(() => null),
    recordUsage: vi.fn(),
    openTerminal: vi.fn(),
    installCommand: vi.fn(() => 'curl install | sh'),
    ...over,
  }
  return { service, invoke: ipcFor(engineHandlers(service)) }
}

describe('engine IPC handlers', () => {
  it('info wraps the active engine capabilities', async () => {
    const { invoke } = setup()
    expect(await invoke('engine:info')).toEqual({
      active: { id: 'claude-cli', label: 'Claude CLI', resume: true, images: true },
    })
  })

  it.each([
    ['engine:status', 'getStatus'],
    ['engine:recheck', 'recheck'],
    ['engine:login', 'login'],
    ['engine:install', 'install'],
    ['engine:update', 'update'],
  ] as const)('%s calls the service and returns the status', async (channel, method) => {
    const { invoke, service } = setup()
    expect(await invoke(channel)).toEqual(ready)
    expect(service[method]).toHaveBeenCalledTimes(1)
  })

  it('usage is null before any turn, install command and terminal pass through', async () => {
    const { invoke, service } = setup()
    expect(await invoke('engine:usage')).toBeNull()
    expect(await invoke('engine:installCommand')).toBe('curl install | sh')
    await invoke('engine:openTerminal')
    expect(service.openTerminal).toHaveBeenCalledTimes(1)
  })

  it('an input is refused where none is allowed, and a service output off the contract is refused', async () => {
    const { invoke, service } = setup({ getStatus: async () => ({ state: 'weird' }) as never })
    await expect(invoke('engine:recheck', { force: true })).rejects.toThrow(/Invalid input/)
    expect(service.recheck).not.toHaveBeenCalled()
    await expect(invoke('engine:status')).rejects.toThrow(/Invalid output/)
  })
})
