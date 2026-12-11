import { describe, expect, it } from 'vitest'
import { createHoldDictationReleaseMatcher, getReleasedModifier } from './hold-release-matcher'

const key = (over: Partial<KeyboardEvent>): KeyboardEvent =>
  ({
    key: 'e',
    code: 'KeyE',
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    ...over,
  }) as KeyboardEvent

describe('hold release matcher', () => {
  const matches = createHoldDictationReleaseMatcher(key({ metaKey: true }))

  it('matches the primary key even after the modifier was released first', () => {
    expect(matches(key({ metaKey: false }))).toBe(true)
  })

  it('matches releasing the held modifier, not an unrelated one', () => {
    expect(matches(key({ key: 'Meta', code: 'MetaLeft', metaKey: false }))).toBe(true)
    expect(matches(key({ key: 'Shift', code: 'ShiftLeft' }))).toBe(false)
  })

  it('ignores an unrelated key', () => {
    expect(matches(key({ key: 'x', code: 'KeyX' }))).toBe(false)
  })

  it('names modifier keys', () => {
    expect(getReleasedModifier(key({ key: 'Control', code: 'ControlRight' }))).toBe('control')
    expect(getReleasedModifier(key({ key: 'e' }))).toBeNull()
  })
})
