import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { ElementView } from '@shared/assets/library'
import { elementOf } from '../../lib/library/fixtures'
import { LibraryPage } from './LibraryPage'

const noop = () => undefined
const html = (elements: ElementView[], kind: ElementView['kind'] = 'logo') =>
  renderToStaticMarkup(
    <LibraryPage
      elements={elements}
      kind={kind}
      onKind={noop}
      onImport={noop}
      onDrop={noop}
      onRename={noop}
      onTags={noop}
      onDelete={noop}
    />,
  )

describe('AC-45 the library page', () => {
  it('shows the elements of the chosen kind with their mention hint', () => {
    const out = html([elementOf('Logo dark', { kind: 'logo' }), elementOf('Hero')])
    expect(out).toContain('@Logo dark')
    expect(out).not.toContain('Hero')
  })

  it('an empty kind explains how to use @', () => {
    expect(html([], 'logo')).toMatch(/No logos yet/)
  })
})
