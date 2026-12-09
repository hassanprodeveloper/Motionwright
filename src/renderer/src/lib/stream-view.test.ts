import { describe, expect, it } from 'vitest'
import { thinkingSummary, toolInputText, toolLabel } from './stream-view'

describe('thinkingSummary', () => {
  it('is the last non-empty line, shortened', () => {
    expect(thinkingSummary('first\n\nsecond line\n  ')).toBe('second line')
    expect(thinkingSummary('x'.repeat(200))).toHaveLength(80)
    expect(thinkingSummary('')).toBe('')
  })
})

describe('toolInputText', () => {
  it('keeps strings and prints objects as JSON', () => {
    expect(toolInputText('ls')).toBe('ls')
    expect(toolInputText({ a: 1 })).toBe('{\n  "a": 1\n}')
    expect(toolInputText(undefined)).toBe('')
  })
})

describe('toolLabel', () => {
  it('words the tool and adds the first string argument', () => {
    expect(toolLabel('web_search', { query: 'kinetic type', n: 3 })).toBe(
      'Web search: kinetic type',
    )
    expect(toolLabel('mcp__motionwright__make_voiceover', {})).toBe('Make voiceover')
    expect(toolLabel('Read', 'a'.repeat(60))).toBe(`Read: ${'a'.repeat(47)}…`)
  })
})
