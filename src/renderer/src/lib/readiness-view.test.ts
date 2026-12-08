import { describe, expect, it } from 'vitest'
import { readinessView } from './readiness-view'

const states = ['ready', 'not-installed', 'outdated', 'broken', 'not-signed-in'] as const

describe('readinessView', () => {
  it('gives every state a title, a badge and a next step', () => {
    for (const state of states) {
      const v = readinessView(state)
      expect(v.title.length).toBeGreaterThan(0)
      expect(v.explanation.length).toBeGreaterThan(0)
    }
  })

  it('offers one primary action per problem state', () => {
    expect(readinessView('not-installed').canInstall).toBe(true)
    expect(readinessView('broken').canInstall).toBe(true)
    expect(readinessView('outdated').canUpdate).toBe(true)
    expect(readinessView('not-signed-in').canSignIn).toBe(true)
    expect(readinessView('ready').canContinue).toBe(true)
  })

  it('never offers a wrong action', () => {
    expect(readinessView('not-installed').canSignIn).toBe(false)
    expect(readinessView('not-installed').canContinue).toBe(false)
    expect(readinessView('outdated').canContinue).toBe(false)
    expect(readinessView('ready').canInstall).toBe(false)
  })

  it('has Terminal fallback steps for every problem state, and none when ready', () => {
    for (const state of states.filter((s) => s !== 'ready'))
      expect(readinessView(state).fallbackSteps.length).toBeGreaterThan(0)
    expect(readinessView('ready').fallbackSteps).toEqual([])
  })

  it('uses a plain command as the fallback for update and sign-in', () => {
    expect(readinessView('outdated').fallbackCommand).toBe('claude update')
    expect(readinessView('not-signed-in').fallbackCommand).toBe('claude')
    expect(readinessView('not-installed').fallbackCommand).toBeUndefined()
  })

  it('shows a non-ready badge variant for problems', () => {
    expect(readinessView('ready').badge).toBe('success')
    expect(readinessView('broken').badge).toBe('error')
    expect(readinessView('outdated').badge).toBe('warning')
  })
})
