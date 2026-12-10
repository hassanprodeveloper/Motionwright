import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CardShell, SummaryCard } from './CardShell'

describe('CardShell', () => {
  it('shows the title, the kind under it and the status', () => {
    const html = renderToStaticMarkup(
      <CardShell eyebrow="Plan" title="My plan" status={{ label: 'Approved', variant: 'success' }}>
        body
      </CardShell>,
    )
    expect(html).toContain('My plan')
    expect(html).toContain('Plan')
    expect(html).toContain('Approved')
    expect(html).toContain('body')
  })
  it('uses the kind as the label when there is no title', () => {
    expect(renderToStaticMarkup(<CardShell eyebrow="Brief" />)).toContain('Brief')
  })
})

describe('SummaryCard', () => {
  it('lists label and value rows', () => {
    const html = renderToStaticMarkup(
      <SummaryCard
        eyebrow="Brief"
        status={{ label: 'Sent' }}
        rows={[{ label: 'Kind', value: 'Video' }]}
      />,
    )
    expect(html).toContain('Kind')
    expect(html).toContain('Video')
  })
})
