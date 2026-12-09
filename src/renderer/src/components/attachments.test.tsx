import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AttachmentChips } from './AttachmentChips'
import { AttachmentThumbs } from './AttachmentThumbs'

const items = [
  { id: 'a', name: 'logo.png', src: 'data:image/png;base64,AAAA' },
  { id: 'b', name: 'Brand photo' },
]

describe('AttachmentThumbs', () => {
  it('renders nothing without attachments', () => {
    expect(renderToStaticMarkup(<AttachmentThumbs />)).toBe('')
  })
  it('shows an image thumbnail and a placeholder tile', () => {
    const html = renderToStaticMarkup(<AttachmentThumbs attachments={items} />)
    expect(html).toContain('alt="logo.png"')
    expect(html).toContain('aria-label="Brand photo"')
  })
  it('counts the ones past the limit', () => {
    expect(renderToStaticMarkup(<AttachmentThumbs attachments={items} maxShown={1} />)).toContain(
      '+1',
    )
  })
})

describe('AttachmentChips', () => {
  it('renders nothing without attachments', () => {
    expect(renderToStaticMarkup(<AttachmentChips onRemove={() => {}} />)).toBe('')
  })
  it('lists each attachment with a remove button', () => {
    const html = renderToStaticMarkup(<AttachmentChips attachments={items} onRemove={() => {}} />)
    expect(html).toContain('logo.png')
    expect(html.match(/<button/g)?.length).toBe(2)
  })
})
