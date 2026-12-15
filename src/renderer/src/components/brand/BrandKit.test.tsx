import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { BrandKitCard } from './BrandKitCard'
import { BrandKitDetail } from './BrandKitDetail'
import { KitFontFields } from './KitFontFields'
import { kit } from './fixtures'

const noop = () => undefined
const summary = {
  id: kit.id,
  status: 'saved' as const,
  name: 'Acme',
  version: 3,
  updatedAt: kit.updatedAt,
  swatch: ['#c2410c', '#0b0b0f'],
}

describe('AC-41 brand kit viewer components', () => {
  it('card shows the name, the colour chips and the actions', () => {
    const html = renderToStaticMarkup(
      <BrandKitCard kit={summary} onOpen={noop} onEditInChat={noop} onDelete={noop} />,
    )
    expect(html).toContain('Acme')
    expect(html).toContain('#c2410c')
    expect(html).toMatch(/>Edit in chat</)
    expect(html).toMatch(/>Open</)
    expect(html).toMatch(/>Delete</)
  })
  it('a draft card has a Draft badge and opens its chat instead of the kit', () => {
    const html = renderToStaticMarkup(
      <BrandKitCard
        kit={{ ...summary, status: 'draft', sessionId: kit.id }}
        onOpen={noop}
        onEditInChat={noop}
        onDelete={noop}
      />,
    )
    expect(html).toContain('Draft')
    expect(html).toMatch(/>Open chat</)
    expect(html).toMatch(/>Delete</)
    expect(html).not.toMatch(/>Edit in chat</)
  })
  it('detail is read-only: palette, fonts, rules, Edit in chat and Delete, no inputs', () => {
    const html = renderToStaticMarkup(
      <BrandKitDetail kit={kit} logoUrl={null} onEditInChat={noop} onDelete={noop} />,
    )
    for (const text of [
      'Primary · Ember',
      'Poppins',
      'Weights 700',
      'Sentence case headlines',
      'No emoji icons',
    ])
      expect(html).toContain(text)
    expect(html).toMatch(/>Edit in chat</)
    expect(html).toMatch(/>Delete</)
    expect(html).not.toMatch(/<input|<textarea|<select/)
  })
})

describe('spec 057 AC-8 saved kit font fields', () => {
  it('the detail shows heading and body font fields for a saved kit', () => {
    const html = renderToStaticMarkup(
      <BrandKitDetail
        kit={kit}
        logoUrl={null}
        onEditInChat={noop}
        onDelete={noop}
        fontFields={
          <KitFontFields
            kitId={kit.id}
            fonts={{ heading: kit.fonts.heading.family, body: kit.fonts.body.family }}
          />
        }
      />,
    )
    expect(html).toContain('Heading font')
    expect(html).toContain('Body font')
  })
})
