import { describe, expect, it } from 'vitest'
import { brandContract } from './ipc/harness/contract-brand'
import { MAX_VERIFY_PASSES, VerifyBudget, VerifyReport } from './verify'

const id = '6f2feee9-84db-43e0-a597-1c2f42e5b0b8'

describe('AC-9 brand IPC contract and verify schemas', () => {
  it('brand:list/get/delete validate', () => {
    expect(brandContract['brand:get'].input.safeParse({ id }).success).toBe(true)
    expect(brandContract['brand:get'].input.safeParse({ id: 'x' }).success).toBe(false)
    expect(brandContract['brand:get'].output.parse(null)).toBeNull()
    expect(brandContract['brand:delete'].output.parse({ deleted: true })).toEqual({ deleted: true })
    expect(brandContract['brand:list'].output.parse([])).toEqual([])
  })
  it('a verify report has a pass within the budget', () => {
    const base = { outputId: id, versionId: 'v1', findings: [], errors: 0, warnings: 0 }
    expect(
      VerifyReport.safeParse({ ...base, pass: MAX_VERIFY_PASSES, passesLeft: 0 }).success,
    ).toBe(true)
    expect(
      VerifyReport.safeParse({ ...base, pass: MAX_VERIFY_PASSES + 1, passesLeft: 0 }).success,
    ).toBe(false)
    expect(VerifyBudget.safeParse({ [id]: 4 }).success).toBe(false)
  })
})
