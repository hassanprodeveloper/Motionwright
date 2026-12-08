import { describe, expect, it } from 'vitest'
import type { Finding } from '@shared/checks'
import { request } from './contract-suite'
import { createFakeGuard } from './fake'
import type { DesignGuard } from './port'
import { runGuards } from './run'

const error: Finding = { code: 'a', severity: 'error', message: 'A' }
const warning: Finding = { code: 'b', severity: 'warning', message: 'B' }
const r = request('/c')

describe('runGuards', () => {
  it('merges the findings of every guard, errors first, without duplicates', async () => {
    const out = await runGuards(
      [createFakeGuard([warning, error]), createFakeGuard([error])],
      r,
      1000,
    )
    expect(out.findings).toEqual([error, warning])
    expect(out.notes).toEqual([])
  })
  it('skips a guard that crashes and says so, keeping the others', async () => {
    const crashing: DesignGuard = {
      name: 'broken',
      check: async () => {
        throw new Error('boom')
      },
    }
    const out = await runGuards([crashing, createFakeGuard([warning])], r, 1000)
    expect(out.findings).toEqual([warning])
    expect(out.notes).toEqual([expect.stringMatching(/broken.*skipped/i)])
  })
  it('skips a guard that takes too long', async () => {
    const slow: DesignGuard = { name: 'slow', check: () => new Promise(() => undefined) }
    const started = Date.now()
    const out = await runGuards([slow, createFakeGuard([error])], r, 30)
    expect(Date.now() - started).toBeLessThan(1000)
    expect(out.findings).toEqual([error])
    expect(out.notes[0]).toMatch(/slow.*too long/i)
  })
  it('returns nothing for no guards', async () => {
    expect(await runGuards([], r)).toEqual({ findings: [], notes: [] })
  })
})
