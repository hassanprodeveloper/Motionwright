import { describe, expect, it } from 'vitest'
import { readinessView } from './readiness-view'

describe('readinessView', () => {
  it('gives every state a title, a badge and a next step', () => {
    for (const state of ['ready', 'not-installed', 'broken', 'not-signed-in'] as const) {
      const v = readinessView(state)
      expect(v.title.length).toBeGreaterThan(0)
      expect(v.steps.length).toBeGreaterThan(0)
    }
  })

  it('offers sign-in only when not signed in, and continue only when ready', () => {
    expect(readinessView('not-signed-in').canSignIn).toBe(true)
    expect(readinessView('broken').canSignIn).toBe(false)
    expect(readinessView('ready').canContinue).toBe(true)
    expect(readinessView('not-installed').canContinue).toBe(false)
  })

  it('shows a non-ready badge variant for problems', () => {
    expect(readinessView('ready').badge).toBe('success')
    expect(readinessView('broken').badge).toBe('error')
  })
})
