import { describe, expect, it } from 'vitest'
import { isDictationShortcut } from './shortcut'

const key = (over: Partial<Parameters<typeof isDictationShortcut>[0]>) => ({
  key: 'e',
  code: 'KeyE',
  metaKey: false,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  ...over,
})

describe('isDictationShortcut', () => {
  it('is Cmd+E on macOS and Ctrl+E elsewhere', () => {
    expect(isDictationShortcut(key({ metaKey: true }), true)).toBe(true)
    expect(isDictationShortcut(key({ ctrlKey: true }), true)).toBe(false)
    expect(isDictationShortcut(key({ ctrlKey: true }), false)).toBe(true)
    expect(isDictationShortcut(key({ metaKey: true }), false)).toBe(false)
  })

  it('ignores extra modifiers and other keys', () => {
    expect(isDictationShortcut(key({ metaKey: true, shiftKey: true }), true)).toBe(false)
    expect(isDictationShortcut(key({ metaKey: true, code: 'KeyR' }), true)).toBe(false)
  })
})
