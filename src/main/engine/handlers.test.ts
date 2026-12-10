import { describe, expect, it, vi } from 'vitest'
import { engineHandlers } from '../ipc/harness/handlers/engine'
import type { EngineSetup } from './setup'

const status = { state: 'not-installed', checkedAt: new Date(0).toISOString() } as const

describe('engine IPC handlers', () => {
  it('AC-33 map every engine:* channel to the setup service', async () => {
    const setup: EngineSetup = {
      info: () => ({ id: 'claude-cli', label: 'Claude Code', resume: true, images: true }),
      getStatus: vi.fn(async () => status),
      recheck: vi.fn(async () => status),
      login: vi.fn(async () => status),
      install: vi.fn(async () => status),
      update: vi.fn(async () => status),
      getUsage: () => null,
      recordUsage: () => undefined,
      openTerminal: vi.fn(),
      installCommand: () => 'curl -fsSL https://claude.ai/install.sh | bash',
    }
    const h = engineHandlers(setup)
    expect(await h['engine:info']()).toEqual({ active: setup.info() })
    for (const c of [
      'engine:status',
      'engine:recheck',
      'engine:login',
      'engine:install',
      'engine:update',
    ] as const)
      expect(await h[c]()).toEqual(status)
    expect(await h['engine:usage']()).toBeNull()
    h['engine:openTerminal']()
    expect(setup.openTerminal).toHaveBeenCalledOnce()
    expect(h['engine:installCommand']()).toContain('install')
  })
})
