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
      voicePack={{ installed: false, onInstall: noop }}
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

describe('AC-52 the Voices tab', () => {
  it('shows recordings and offers the voice pack when it is not installed', () => {
    const out = html([elementOf('My narration', { kind: 'voice' })], 'voice')
    expect(out).toContain('My narration')
    expect(out).toMatch(/Download the voice pack|Install the voice pack/)
  })
})
