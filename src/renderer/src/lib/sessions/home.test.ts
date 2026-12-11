import { describe, expect, it } from 'vitest'
import { startInput } from './home'

describe('AC-41 start from Home', () => {
  it('AC-41 a written prompt becomes the first message', () => {
    expect(startInput({ text: ' Make a logo ', mentions: [], attachmentIds: [] })).toEqual({
      message: { kind: 'text', text: 'Make a logo' },
    })
  })
  it('AC-41 an empty box or no draft starts a blank "New chat"', () => {
    expect(startInput(null)).toEqual({})
    expect(startInput({ text: '  ', mentions: [], attachmentIds: [] })).toEqual({})
  })
})
