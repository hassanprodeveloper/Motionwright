import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { OwnVoiceCards } from './OwnVoiceCards'

const mine = [
  { id: 'a1', name: 'Ana', seconds: 12, createdAt: 'x' },
  { id: 'b2', name: 'Bo', seconds: 20, createdAt: 'x' },
]
const html = (selectedId?: string, uploads = mine) =>
  renderToStaticMarkup(
    <OwnVoiceCards
      uploads={uploads}
      selectedId={selectedId}
      previewUrl={async () => null}
      onSelect={() => undefined}
    />,
  )

describe('OwnVoiceCards', () => {
  it('shows nothing when there is no voice of your own', () => {
    expect(html(undefined, [])).toBe('')
  })
  it('lists each voice with Play and Choose, under My voices, with no developer words', () => {
    const out = html()
    expect(out).toContain('My voices')
    expect(out).toContain('Play Ana')
    expect(out).toContain('Choose Bo')
    expect(out).toContain('0:12')
    expect(out).not.toMatch(/clone|reference/i)
  })
  it('marks the chosen voice', () => {
    const out = html('b2')
    expect(out).toContain('Chosen')
    expect(out.match(/aria-pressed="true"/g)).toHaveLength(1)
  })
})
