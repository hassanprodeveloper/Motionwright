import { describe, expect, it } from 'vitest'
import { elementNameProblem, parseTags, tagsProblem } from './element-edit'

describe('element rename and tag rules', () => {
  it('names must be present and short', () => {
    expect(elementNameProblem('  ')).toBe('Give it a name.')
    expect(elementNameProblem('x'.repeat(61))).toMatch(/60 characters/)
    expect(elementNameProblem('Logo dark')).toBeUndefined()
  })

  it('tags are split on commas, trimmed and unique', () => {
    expect(parseTags(' brand, dark ,, brand')).toEqual(['brand', 'dark'])
    expect(tagsProblem(Array.from({ length: 11 }, (_, i) => `t${String(i)}`).join(','))).toMatch(
      /10 tags/,
    )
    expect(tagsProblem('x'.repeat(31))).toMatch(/30 characters/)
    expect(tagsProblem('a, b')).toBeUndefined()
  })
})
