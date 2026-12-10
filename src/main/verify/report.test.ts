import { describe, expect, it } from 'vitest'
import { MAX_LISTED_FINDINGS, type VerifyFinding } from '@shared/verify'
import { RESULT_SUMMARY_MAX } from '@shared/tools/manifest'
import { budgetUsedOutcome, reportOutcome, sortFindings } from './report'

const f = (
  code: VerifyFinding['code'],
  severity: VerifyFinding['severity'],
  message = `${code} problem`,
): VerifyFinding => ({
  code,
  severity,
  message,
  fix: `fix ${code}`,
})
const report = (findings: VerifyFinding[], pass = 1) => ({
  outputId: '6f2feee9-84db-43e0-a597-1c2f42e5b0b8',
  versionId: 'v1',
  pass,
  passesLeft: 3 - pass,
  findings,
  errors: findings.filter((x) => x.severity === 'error').length,
  warnings: findings.filter((x) => x.severity === 'warning').length,
  contactSheet: '/s/verify/o/v1/contact-sheet.png',
})

describe('AC-36 verify outcome for the agent', () => {
  it('sorts errors first and removes duplicates', () => {
    const s = sortFindings([
      f('small-text', 'warning'),
      f('contrast', 'error'),
      f('contrast', 'error'),
    ])
    expect(s.map((x) => x.code)).toEqual(['contrast', 'small-text'])
  })
  it('summarises pass, counts, findings with fixes, and attaches the contact sheet', () => {
    const o = reportOutcome(report([f('safe-area', 'error'), f('small-text', 'warning')]))
    expect(o.status).toBe('ok')
    if (o.status !== 'ok') return
    expect(o.summary).toMatch(/^Pass 1 of 3/)
    expect(o.summary).toContain('1 error')
    expect(o.summary).toContain('[safe-area] safe-area problem → fix safe-area')
    expect(o.preview).toBe('/s/verify/o/v1/contact-sheet.png')
  })
  it('lists at most 10 findings, says how many more, and stays under the summary limit', () => {
    const many = Array.from({ length: 25 }, (_, i) =>
      f('contrast', 'error', `box ${i} ${'x'.repeat(200)}`),
    )
    const o = reportOutcome(report(many))
    if (o.status !== 'ok') throw new Error('expected ok')
    expect(o.summary.match(/\[contrast\]/g)).toHaveLength(MAX_LISTED_FINDINGS)
    expect(o.summary).toContain('15 more')
    expect(o.summary.length).toBeLessThanOrEqual(RESULT_SUMMARY_MAX)
  })
  it('on the last pass tells the agent to show the user', () => {
    const o = reportOutcome(report([f('contrast', 'error')], 3))
    if (o.status !== 'ok') throw new Error('expected ok')
    expect(o.summary).toMatch(/show the user/i)
  })
  it('a used-up budget is an error with a fix', () => {
    expect(budgetUsedOutcome(3)).toMatchObject({
      status: 'error',
      fix: expect.stringMatching(/user/i),
    })
  })
})
