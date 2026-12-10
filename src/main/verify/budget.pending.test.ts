import { randomUUID } from 'node:crypto'
import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { MAX_VERIFY_PASSES, VerifyBudget } from '@shared/verify'
import { budgetFile, resetVerifyBudgets, takeVerifyPass } from './budget'

describe('AC-34 verify budget: at most 3 passes per output until the user replies', () => {
  it('counts passes per output and refuses the fourth', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-budget-'))
    const a = randomUUID()
    const b = randomUUID()
    expect(await takeVerifyPass(dir, a)).toEqual({ ok: true, pass: 1, passesLeft: 2 })
    expect(await takeVerifyPass(dir, a)).toEqual({ ok: true, pass: 2, passesLeft: 1 })
    expect(await takeVerifyPass(dir, b)).toEqual({ ok: true, pass: 1, passesLeft: 2 })
    expect(await takeVerifyPass(dir, a)).toEqual({ ok: true, pass: 3, passesLeft: 0 })
    expect(await takeVerifyPass(dir, a)).toEqual({ ok: false, used: MAX_VERIFY_PASSES })
    expect(VerifyBudget.parse(JSON.parse(await readFile(budgetFile(dir), 'utf8')))).toEqual({
      [a]: 3,
      [b]: 1,
    })
  })
  it('reset clears every count; a missing file is fine', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-budget-'))
    await resetVerifyBudgets(dir)
    const a = randomUUID()
    for (let i = 0; i < 3; i++) await takeVerifyPass(dir, a)
    await resetVerifyBudgets(dir)
    expect(await takeVerifyPass(dir, a)).toMatchObject({ ok: true, pass: 1 })
  })
  it('a corrupt file counts as empty instead of failing verify', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-budget-'))
    const { mkdir, writeFile } = await import('node:fs/promises')
    await mkdir(join(dir, 'verify'), { recursive: true })
    await writeFile(budgetFile(dir), '{oops')
    expect(await takeVerifyPass(dir, randomUUID())).toMatchObject({ ok: true, pass: 1 })
  })
})
