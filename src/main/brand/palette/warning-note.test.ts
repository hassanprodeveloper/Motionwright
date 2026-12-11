import { describe, expect, it } from 'vitest'
import { warningNote } from './warning-note'

describe('warningNote', () => {
  it('is empty when no palette has a warning', () => {
    expect(warningNote([{ name: 'A', warnings: [] }])).toBe('')
  })

  it('names the palette and each warning, and asks for one plain sentence', () => {
    const note = warningNote([
      { name: 'A', warnings: [] },
      { name: 'B', warnings: ['Main and accent look alike for red-green colour blindness.'] },
    ])
    expect(note).toContain('"B"')
    expect(note).toContain('Main and accent look alike for red-green colour blindness.')
    expect(note).not.toContain('"A"')
    expect(note).toMatch(/one sentence/i)
  })
})
