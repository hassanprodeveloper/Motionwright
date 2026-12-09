import { chmod, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { checkClaude } from './status'
import { createRun } from './probe'
import { candidatePaths } from './locate'

const posix = process.platform === 'win32' ? describe.skip : describe
let dir: string

async function fakeCli(name: string, body: string): Promise<string> {
  const file = join(dir, name)
  await writeFile(file, `#!/bin/sh\n${body}\n`)
  await chmod(file, 0o755)
  return file
}

const SIGNED_IN = `case "$1" in --version) echo "2.1.337 (Claude Code)";; auth) echo '{"loggedIn":true,"email":"me@x.io"}';; esac`
const SIGNED_OUT = `case "$1" in --version) echo "2.1.337 (Claude Code)";; auth) echo '{"loggedIn":false}'; exit 1;; esac`

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'mw-claude-'))
})

posix('checkClaude with a fake CLI', () => {
  const run = createRun(30_000)

  it('is ready when the CLI runs and is signed in, without leaking the email', async () => {
    const path = await fakeCli('claude', SIGNED_IN)
    const s = await checkClaude({ candidates: [path], run })
    expect(s).toMatchObject({ state: 'ready', version: '2.1.337', path })
    expect(JSON.stringify(s)).not.toContain('me@x.io')
  })

  it('keeps only the plan name from auth status', async () => {
    const path = await fakeCli(
      'claude',
      `case "$1" in --version) echo "2.1.337";; auth) echo '{"loggedIn":true,"subscriptionType":"max","planTier":"max_5x","email":"me@x.io"}';; esac`,
    )
    const s = await checkClaude({ candidates: [path], run })
    expect(s).toMatchObject({ state: 'ready', plan: 'Max 5x' })
    expect(JSON.stringify(s)).not.toContain('me@x.io')
  })

  it('names the plan from the subscription type when there is no tier', async () => {
    const path = await fakeCli(
      'claude',
      `case "$1" in --version) echo "2.1.337";; auth) echo '{"loggedIn":true,"subscriptionType":"pro"}';; esac`,
    )
    expect(await checkClaude({ candidates: [path], run })).toMatchObject({ plan: 'Pro' })
  })

  it('is not-signed-in when loggedIn is false', async () => {
    const path = await fakeCli('claude', SIGNED_OUT)
    expect(await checkClaude({ candidates: [path], run })).toMatchObject({
      state: 'not-signed-in',
      version: '2.1.337',
    })
  })

  it('is outdated below the minimum version, before checking sign-in', async () => {
    const path = await fakeCli(
      'claude',
      `case "$1" in --version) echo "2.1.100 (Claude Code)";; esac`,
    )
    expect(await checkClaude({ candidates: [path], run })).toMatchObject({
      state: 'outdated',
      version: '2.1.100',
      minimum: '2.1.330',
    })
  })

  it('is not-installed when nothing exists and nothing was saved', async () => {
    expect((await checkClaude({ candidates: [], run })).state).toBe('not-installed')
  })

  it('is broken when a saved path is gone', async () => {
    const s = await checkClaude({ candidates: [], savedPath: '/gone/claude', run })
    expect(s).toMatchObject({ state: 'broken', lastPath: '/gone/claude' })
  })

  it('is broken when the CLI exists but fails to run', async () => {
    const path = await fakeCli('claude', 'exit 3')
    expect(await checkClaude({ candidates: [path], run })).toMatchObject({ state: 'broken' })
  })

  it('is broken when the CLI hangs (timeout)', async () => {
    const path = await fakeCli('claude', 'sleep 5')
    const s = await checkClaude({ candidates: [path], run: createRun(200) })
    expect(s).toMatchObject({ state: 'broken', reason: expect.stringContaining('in time') })
  })

  it('is broken when auth status is not JSON', async () => {
    const path = await fakeCli(
      'claude',
      `case "$1" in --version) echo 2.1.337;; auth) echo hi;; esac`,
    )
    expect((await checkClaude({ candidates: [path], run })).state).toBe('broken')
  })
})

describe('candidatePaths', () => {
  it('puts the saved path first and includes known macOS folders', () => {
    const list = candidatePaths({
      platform: 'darwin',
      home: '/h',
      pathEnv: '/usr/bin',
      savedPath: '/saved/claude',
    })
    expect(list[0]).toBe('/saved/claude')
    expect(list).toContain('/h/.local/bin/claude')
    expect(list).toContain('/opt/homebrew/bin/claude')
  })

  it('uses .exe and .cmd on Windows', () => {
    const list = candidatePaths({ platform: 'win32', home: 'C:\\u', pathEnv: '' })
    expect(list.some((p) => p.endsWith('claude.cmd'))).toBe(true)
  })
})
