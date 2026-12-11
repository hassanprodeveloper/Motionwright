import { describe, expect, it } from 'vitest'
import { NEW_SESSION_TITLE } from '@shared/sessions'
import { AUTO_TITLE_MAX, titleFromMessage } from './title'

describe('AC-3 title from the first message', () => {
  it('AC-3 uses the first non-empty line with whitespace collapsed', () => {
    expect(titleFromMessage('\n  Make   a thumbnail\nfor my video')).toBe('Make a thumbnail')
  })
  it('AC-3 cuts long text at a word boundary and adds an ellipsis', () => {
    const t = titleFromMessage('word '.repeat(40))
    expect(t.endsWith('…')).toBe(true)
    expect(t.length).toBeLessThanOrEqual(AUTO_TITLE_MAX + 1)
    expect(t.slice(0, -1).endsWith('word')).toBe(true)
  })
  it('AC-3 falls back to "New chat" for empty text', () => {
    expect(titleFromMessage('   ')).toBe(NEW_SESSION_TITLE)
  })
})
