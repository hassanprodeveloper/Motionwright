import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CollapsibleText, isLongText } from './CollapsibleText'

describe('CollapsibleText', () => {
  it('detects long text by characters or lines', () => {
    expect(isLongText('short')).toBe(false)
    expect(isLongText('x'.repeat(601))).toBe(true)
    expect(isLongText(Array(9).fill('a').join('\n'))).toBe(true)
  })
  it('shows no toggle for short text', () => {
    expect(renderToStaticMarkup(<CollapsibleText text="hi" />)).not.toContain('Show more')
  })
  it('starts folded with Show more for long text', () => {
    const html = renderToStaticMarkup(<CollapsibleText text={'x'.repeat(700)} />)
    expect(html).toContain('Show more')
    expect(html).toContain('data-collapsed')
  })
})
