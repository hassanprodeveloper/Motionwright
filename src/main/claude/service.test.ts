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
    installRun: run,
    platform: 'darwin',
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

describe('claude service install and update', () => {
  it('installs with the official installer, then re-checks and finds the CLI', async () => {
    let installed = false
    const calls: string[][] = []
    const run: Run = async (file, args) => {
      calls.push([file, ...args])
      if (args[0] === '-c' || args.includes('-Command')) {
        installed = true
        return { ok: true, stdout: '' }
      }
      return answers(true)(file, args)
    }
    const store = createSettingsStore(await mkdtemp(join(tmpdir(), 'mw-svc-')))
    const service = createClaudeService({
      store,
      run,
      loginRun: run,
      installRun: run,
      platform: 'darwin',
      findCandidates: async () => (installed ? ['/home/u/.local/bin/claude'] : []),
      onChange: vi.fn(),
    })
    expect((await service.recheck()).state).toBe('not-installed')
    expect((await service.install()).state).toBe('ready')
    expect(
      calls.some(
        (c) => c[0] === '/bin/bash' && c[2] === 'curl -fsSL https://claude.ai/install.sh | bash',
      ),
    ).toBe(true)
  })

  it('stays not-installed when the installer fails', async () => {
    const run: Run = async () => ({ ok: false, reason: 'exit', detail: 'exited with code 1' })
    const store = createSettingsStore(await mkdtemp(join(tmpdir(), 'mw-svc-')))
    const service = createClaudeService({
      store,
      run,
      loginRun: run,
      installRun: run,
      platform: 'darwin',
      findCandidates: async () => [],
      onChange: vi.fn(),
    })
    expect((await service.install()).state).toBe('not-installed')
  })

  it('update runs `claude update` for an outdated CLI and re-checks', async () => {
    let version = '2.1.100'
    const seen: string[][] = []
    const run: Run = async (file, args) => {
      seen.push(args)
      if (args[0] === 'update') {
        version = '2.1.337'
        return { ok: true, stdout: '' }
      }
      if (args[0] === '--version') return { ok: true, stdout: `${version} (Claude Code)` }
      return { ok: true, stdout: '{"loggedIn":true}' }
    }
    const store = createSettingsStore(await mkdtemp(join(tmpdir(), 'mw-svc-')))
    const service = createClaudeService({
      store,
      run,
      loginRun: run,
      installRun: run,
      platform: 'darwin',
      findCandidates: async () => ['/fake/claude'],
      onChange: vi.fn(),
    })
    expect((await service.recheck()).state).toBe('outdated')
    expect((await service.update()).state).toBe('ready')
    expect(seen.some((a) => a[0] === 'update')).toBe(true)
  })

  it('keeps the latest usage and tells the app when it changes', async () => {
    const { service, usageChanged } = await setupUsage()
    expect(service.getUsage()).toBeNull()
    service.recordUsage([{ id: 'five_hour', utilization: 0.2, resetsAt: 10 }])
    expect(service.getUsage()).toMatchObject({
      windows: [{ id: 'five_hour', utilization: 0.2, resetsAt: 10 }],
    })
    expect(usageChanged).toHaveBeenCalledTimes(1)
  })
})

async function setupUsage() {
  const store = createSettingsStore(await mkdtemp(join(tmpdir(), 'mw-svc-')))
  const usageChanged = vi.fn()
  const run = answers(true)
  const service = createClaudeService({
    store,
    run,
    loginRun: run,
    installRun: run,
    platform: 'darwin',
    findCandidates: async () => ['/fake/claude'],
    onChange: vi.fn(),
    onUsageChange: usageChanged,
  })
  return { service, usageChanged }
}
