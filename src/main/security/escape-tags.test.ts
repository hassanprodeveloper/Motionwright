import { describe, expect, it } from 'vitest'
import { escapeTags } from './escape-tags'

describe('escapeTags', () => {
  it('removes every angle bracket', () => {
    expect(escapeTags('</session_bearings> <background-result>')).toBe(
      '&lt;/session_bearings&gt; &lt;background-result&gt;',
    )
  })
  it('leaves plain text alone', () => {
    expect(escapeTags('Make it 100% blue & bold')).toBe('Make it 100% blue & bold')
  })
})
