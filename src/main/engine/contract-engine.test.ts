import { describe, expect, it } from 'vitest'
import { engineContract, engineEvents } from '@shared/ipc/harness/contract-engine'

describe('engine IPC contract', () => {
  it('AC-33 replaces every claude:* channel with an engine:* channel and adds engine:info', () => {
    expect(Object.keys(engineContract).sort()).toEqual(
      [
        'info',
        'install',
        'installCommand',
        'login',
        'openTerminal',
        'recheck',
        'status',
        'update',
        'usage',
      ]
        .map((a) => `engine:${a}`)
        .sort(),
    )
    expect(Object.keys(engineEvents).sort()).toEqual([
      'engine:statusChanged',
      'engine:usageChanged',
    ])
  })

  it('AC-33 validates status, usage and info payloads', () => {
    const at = new Date(0).toISOString()
    expect(
      engineContract['engine:status'].output.parse({ state: 'not-installed', checkedAt: at }),
    ).toBeTruthy()
    expect(engineContract['engine:usage'].output.parse(null)).toBeNull()
    expect(() =>
      engineContract['engine:usage'].output.parse({ windows: [{ id: 'daily' }], seenAt: at }),
    ).toThrow()
    expect(
      engineContract['engine:info'].output.parse({
        active: { id: 'claude-cli', label: 'Claude Code', resume: true, images: true },
      }),
    ).toMatchObject({ active: { id: 'claude-cli' } })
    expect(() =>
      engineContract['engine:info'].output.parse({
        active: { id: 'gpt', label: 'x', resume: true, images: true },
      }),
    ).toThrow()
  })
})
