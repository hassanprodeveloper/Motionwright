import { describe, expect, it } from 'vitest'
import { checksView } from './checks-view'

const base = { errors: 0, warnings: 0, fixed: 0, messages: [] as string[] }

describe('checksView', () => {
  it('says the checks passed when nothing was found', () => {
    expect(checksView(base)).toEqual({ label: 'Checks passed', isClean: true, messages: [] })
  })
  it('reports automatic fixes, singular and plural', () => {
    expect(checksView({ ...base, fixed: 1 }).label).toBe('Fixed 1 issue automatically')
    expect(checksView({ ...base, fixed: 2 }).label).toBe('Fixed 2 issues automatically')
    expect(checksView({ ...base, fixed: 2 }).isClean).toBe(true)
  })
  it('counts what is left as notes and offers the messages', () => {
    const v = checksView({ ...base, errors: 1, warnings: 2, messages: ['a', 'b', 'c'] })
    expect(v).toEqual({ label: '3 notes', isClean: false, messages: ['a', 'b', 'c'] })
    expect(checksView({ ...base, warnings: 1, messages: ['a'] }).label).toBe('1 note')
  })
  it('keeps the fixed count visible when notes remain', () => {
    expect(checksView({ ...base, fixed: 2, warnings: 1, messages: ['a'] }).label).toBe(
      'Fixed 2 issues automatically, 1 note',
    )
  })
  it('counts a skipped check as a note', () => {
    expect(checksView({ ...base, messages: ['The lint check was skipped.'] }).label).toBe('1 note')
  })
})
