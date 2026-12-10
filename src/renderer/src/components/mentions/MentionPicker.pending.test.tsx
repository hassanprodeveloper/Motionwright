import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { elementOf } from '../../lib/library/fixtures'
import { MentionPicker, mentionOptionId } from './MentionPicker'

const noop = () => undefined
const items = [elementOf('Logo', { kind: 'logo' }), elementOf('Voiceover', { kind: 'voice' })]
const html = (activeIndex: number, list = items, query = 'lo') =>
  renderToStaticMarkup(
    <MentionPicker
      items={list}
      activeIndex={activeIndex}
      query={query}
      onPick={noop}
      onActiveChange={noop}
      onClose={noop}
      listId="mentions"
    />,
  )

describe('AC-42 the picker shows kinds with icons and the active row', () => {
  it('renders a listbox with one option per element and its kind label', () => {
    const out = html(0)
    expect(out).toContain('role="listbox"')
    expect(out.match(/role="option"/g)).toHaveLength(2)
    expect(out).toContain('Logo')
    expect(out).toContain('Voice')
  })

  it('marks only the active row selected, with a stable id', () => {
    const out = html(1)
    expect(out.match(/aria-selected="true"/g)).toHaveLength(1)
    expect(out).toContain(`id="${mentionOptionId('mentions', 1)}"`)
  })

  it('shows an empty state naming the query', () => {
    expect(html(0, [], 'zzz')).toContain('No elements match')
  })
})
