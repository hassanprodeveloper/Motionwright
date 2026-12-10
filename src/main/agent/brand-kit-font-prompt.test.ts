import { describe, expect, it } from 'vitest'
import { BRAND_KIT_PROMPT } from './brand-kit-prompt'
import { TOOL_DESCRIPTIONS } from './tool-descriptions'

describe('own fonts in the brand kit prompt', () => {
  it('asks heading, body or both once per font, recommended first by category, then calls use_font', () => {
    expect(BRAND_KIT_PROMPT).toMatch(/Fonts the user added/)
    expect(BRAND_KIT_PROMPT).toMatch(/heading, the body or both/i)
    expect(BRAND_KIT_PROMPT).toMatch(/once per font/i)
    expect(BRAND_KIT_PROMPT).toMatch(/display or script[^.]*heading/i)
    expect(BRAND_KIT_PROMPT).toMatch(/use_font/)
  })
  it('never lets the model handle the file or replace the uploaded font by itself', () => {
    expect(BRAND_KIT_PROMPT).toMatch(/never write a file path/i)
    expect(BRAND_KIT_PROMPT).toMatch(/do not replace an uploaded font/i)
    expect(TOOL_DESCRIPTIONS.use_font).toMatch(/candidate/)
  })
})
