import { describe, expect, it } from 'vitest'
import type { ModuleManifest } from '@shared/modules'
import type { Run } from '../claude/probe'
import { checkHealth } from './health'

const m = {
  id: 'x',
  name: 'Tool',
  health: { args: ['--version'], expect: '^1\\.2' },
} as unknown as ModuleManifest
const target = { file: '/bin/tool', args: ['script.mjs'] }

describe('checkHealth', () => {
  it('passes when output matches and passes script args first', async () => {
    let seen: string[] = []
    const run: Run = async (_f, args) => ((seen = args), { ok: true, stdout: '1.2.3\n' })
    expect((await checkHealth(m, target, run)).ok).toBe(true)
    expect(seen).toEqual(['script.mjs', '--version'])
  })
  it('fails on unexpected output or a run error', async () => {
    expect((await checkHealth(m, target, async () => ({ ok: true, stdout: '9.9' }))).ok).toBe(false)
    const r = await checkHealth(m, target, async () => ({ ok: false, reason: 'exit', detail: 'x' }))
    expect(r.ok).toBe(false)
  })
})

describe('checkHealth: slow modules', () => {
  it('passes the manifest timeout to the run, so a cold first import is not cut off', async () => {
    const slow = { ...m, health: { ...m.health, timeoutMs: 120_000 } } as unknown as ModuleManifest
    let seen: number | undefined
    const run: Run = async (_f, _a, timeoutMs) => (
      (seen = timeoutMs),
      { ok: true, stdout: '1.2.3' }
    )
    await checkHealth(slow, target, run)
    expect(seen).toBe(120_000)
    await checkHealth(m, target, run)
    expect(seen).toBeUndefined()
  })
})
