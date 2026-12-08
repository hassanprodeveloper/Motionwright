import { describe, expect, it } from 'vitest'
import { SYSTEM_PROMPT } from './system-prompt'

describe('system prompt', () => {
  it('states the scope rule, the locked fields and the tool-only rule', () => {
    expect(SYSTEM_PROMPT).toMatch(/decline/i)
    expect(SYSTEM_PROMPT).toMatch(/locked/i)
    expect(SYSTEM_PROMPT).toMatch(/only .*tools/i)
  })
  it('uses the glossary words and avoids banned ones', () => {
    expect(SYSTEM_PROMPT).toContain('generation')
    expect(SYSTEM_PROMPT).not.toMatch(/\bproject\b/i)
  })
})
