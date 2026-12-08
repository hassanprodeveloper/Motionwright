import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Finding } from '@shared/checks'
import { runGuardContract, request } from './contract-suite'
import { createFakeGuard } from './fake'

const error: Finding = { code: 'bad', severity: 'error', message: 'Bad thing' }
const dir = async (): Promise<string> => {
  const d = await mkdtemp(join(tmpdir(), 'mw-guard-'))
  await writeFile(join(d, 'index.html'), '<p/>')
  return d
}

runGuardContract('FakeGuard', {
  clean: async () => ({ guard: createFakeGuard([]), compositionDir: await dir() }),
  flagged: async () => ({ guard: createFakeGuard([error]), compositionDir: await dir() }),
})

describe('FakeGuard', () => {
  it('tells a function script which call it is', async () => {
    const guard = createFakeGuard((_r, call) => (call === 1 ? [error] : []))
    const r = request(await dir())
    expect(await guard.check(r)).toEqual([error])
    expect(await guard.check(r)).toEqual([])
  })
})
