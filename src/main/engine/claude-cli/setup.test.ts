import { describe, expect, it, vi } from 'vitest'
import type { ClaudeService } from '../../claude/service'
import { createClaudeCliSetup } from './setup'

const status = { state: 'not-installed', checkedAt: new Date(0).toISOString() } as const

describe('Claude CLI engine setup', () => {
  it('AC-33 wraps the kept Claude service one to one', async () => {
    const service: ClaudeService = {
      getStatus: vi.fn(async () => status),
      recheck: vi.fn(async () => status),
      login: vi.fn(async () => status),
      install: vi.fn(async () => status),
      update: vi.fn(async () => status),
      getUsage: () => null,
      recordUsage: vi.fn(),
    }
    const openTerminal = vi.fn()
    const setup = createClaudeCliSetup({ service, openTerminal, platform: 'darwin' })
    expect(setup.info()).toMatchObject({ id: 'claude-cli', resume: true, images: true })
    for (const m of ['getStatus', 'recheck', 'login', 'install', 'update'] as const) {
      expect(await setup[m]()).toEqual(status)
      expect(service[m]).toHaveBeenCalledOnce()
    }
    setup.recordUsage([{ id: 'five_hour', utilization: 0.1, resetsAt: 1 }])
    expect(service.recordUsage).toHaveBeenCalledOnce()
    setup.openTerminal()
    expect(openTerminal).toHaveBeenCalledOnce()
    expect(setup.installCommand()).toContain('install')
    expect(
      createClaudeCliSetup({ service, openTerminal, platform: 'aix' }).installCommand(),
    ).toBeNull()
  })
})
