import { describe, expect, it } from 'vitest'
import type { Finding } from '@shared/checks'
import { fixRequest, summarizeChecks } from './checks'

const err = (code: string, extra: Partial<Finding> = {}): Finding => ({
  code,
  severity: 'error',
  message: `Problem ${code}`,
  ...extra,
})
const warn = (code: string): Finding => ({ code, severity: 'warning', message: `Note ${code}` })

describe('summarizeChecks', () => {
  it('counts what is left and lists errors, then warnings, then notes', () => {
    const c = summarizeChecks({ now: [warn('w'), err('e')], notes: ['A check was skipped.'] })
    expect(c).toEqual({
      errors: 1,
      warnings: 1,
      fixed: 0,
      messages: ['Problem e', 'Note w', 'A check was skipped.'],
    })
  })
  it('counts the first-pass findings that are gone as fixed', () => {
    const c = summarizeChecks({
      before: [err('a'), err('b'), warn('c')],
      now: [err('b')],
      notes: [],
    })
    expect(c).toMatchObject({ fixed: 2, errors: 1, warnings: 0 })
  })
  it('keeps at most 5 messages', () => {
    const now = ['1', '2', '3', '4', '5', '6', '7'].map((c) => warn(c))
    expect(summarizeChecks({ now, notes: [] }).messages).toHaveLength(5)
  })
})

describe('fixRequest', () => {
  it('lists each finding with its place and fix hint, and says the next render goes ahead', () => {
    const text = fixRequest([
      err('a', { file: 'index.html', line: 4, fixHint: 'Do this' }),
      warn('w'),
    ])
    expect(text).toContain('index.html:4')
    expect(text).toContain('Problem a')
    expect(text).toContain('Fix: Do this')
    expect(text).toContain('Note w')
    expect(text).toMatch(/write_files.*render again/is)
    expect(text).toMatch(/goes ahead|will go ahead/i)
  })
})
