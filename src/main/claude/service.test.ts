import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { createSettingsStore } from '../settings/store'
import type { Run } from './probe'
import { createClaudeService } from './service'

const answers =
  (loggedIn: boolean): Run =>
  async (_file, args) =>
    args[0] === '--version'
      ? { ok: true, stdout: '2.1.337 (Claude Code)' }
      : { ok: true, stdout: JSON.stringify({ loggedIn }) }

async function setup(run: Run) {
  const store = createSettingsStore(await mkdtemp(join(tmpdir(), 'mw-svc-')))
  const onChange = vi.fn()
  const service = createClaudeService({
    store,
    run,
    loginRun: run,
    findCandidates: async (saved) => [saved ?? '/fake/claude'],
    onChange,
  })
  return { store, onChange, service }
}

describe('claude service', () => {
  it('saves the working path and notifies when the state changes', async () => {
    const { service, store, onChange } = await setup(answers(true))
    const s = await service.recheck()
    expect(s.state).toBe('ready')
    expect((await store.load()).claude.lastKnownPath).toBe('/fake/claude')
    expect(onChange).toHaveBeenCalledTimes(1)
    await service.recheck()
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('login runs the CLI sign-in then re-checks', async () => {
    let loggedIn = false
    const run: Run = async (file, args) => {
      if (args[0] === 'auth' && args[1] === 'login') {
        loggedIn = true
        return { ok: true, stdout: '' }
      }
      return answers(loggedIn)(file, args)
    }
    const { service } = await setup(run)
    expect((await service.recheck()).state).toBe('not-signed-in')
    expect((await service.login()).state).toBe('ready')
  })

  it('getStatus checks once and then returns the cached state', async () => {
    const run = vi.fn(answers(true))
    const { service } = await setup(run)
    await service.getStatus()
    const calls = run.mock.calls.length
    await service.getStatus()
    expect(run.mock.calls.length).toBe(calls)
  })
})
