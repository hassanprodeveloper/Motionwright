import { describe, expect, it } from 'vitest'
import { BRAND_STEPS, stepHasProblem } from './brand-steps'
import { emptyDraft } from './brand-view'

describe('stepHasProblem', () => {
  it('has one entry per step', () => {
    expect(stepHasProblem(emptyDraft())).toHaveLength(BRAND_STEPS.length)
  })
  it('marks only the basics step while the name is empty', () => {
    expect(stepHasProblem(emptyDraft())).toEqual([true, false, false, false, false])
  })
  it('marks the step that holds the bad value', () => {
    const d = {
      ...emptyDraft(),
      name: 'Acme',
      accent: 'red',
      headingFamily: '',
      tone: 'x'.repeat(201),
    }
    expect(stepHasProblem(d)).toEqual([false, true, true, true, false])
  })
})
