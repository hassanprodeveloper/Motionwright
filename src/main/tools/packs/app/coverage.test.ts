import { describe, expect, it } from 'vitest'
import { modulesContract } from '@shared/ipc/contract-modules'
import { harnessContract } from '@shared/ipc/harness/contract'
import { NOT_FOR_AGENT } from './not-for-agent'
import { APP_TOOLS } from './specs'
import { mappedChannels } from './tiers'

describe('app tools cover every channel (spec 056 AC-16)', () => {
  const mapped = mappedChannels()
  const channels = Object.keys(harnessContract)

  it('every harness channel is an app action with a tier, or listed in NOT_FOR_AGENT with a reason', () => {
    const undecided = channels.filter((c) => !mapped.has(c) && !NOT_FOR_AGENT[c])
    expect(undecided, `Decide a tier or NOT_FOR_AGENT for: ${undecided.join(', ')}`).toEqual([])
  })

  it('no channel is both mapped and excluded, and every exclusion has a reason and a live channel', () => {
    for (const [channel, reason] of Object.entries(NOT_FOR_AGENT)) {
      expect(mapped.has(channel), `${channel} is mapped and excluded`).toBe(false)
      expect(reason.length).toBeGreaterThan(10)
      expect(channels).toContain(channel)
    }
  })

  it('every mapped channel exists in a contract (or is ui:navigate)', () => {
    const known = new Set([...channels, ...Object.keys(modulesContract), 'ui:navigate'])
    for (const channel of mapped.keys()) expect(known.has(channel), channel).toBe(true)
  })

  it('AC-11: engine login, install, update and terminal are never mapped', () => {
    for (const c of ['engine:login', 'engine:install', 'engine:update', 'engine:openTerminal'])
      expect(mapped.has(c)).toBe(false)
  })

  it('AC-2/AC-6: deleting, rolling back, exporting and emptying are confirm tier', () => {
    const tiers = new Map(
      APP_TOOLS.flatMap((t) => Object.entries(t.actions).map(([n, a]) => [n, a.tier] as const)),
    )
    for (const n of [
      'delete_session',
      'delete_output',
      'rollback_output',
      'export_output',
      'delete_collection',
      'delete_element',
      'import_elements',
      'export_data',
      'install_module',
      'repair_module',
      'remove_module',
    ])
      expect(tiers.get(n), n).toBe('confirm')
  })
})
