import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Mention } from '@shared/elements'
import { elementOf } from '../../lib/library/fixtures'
import { MentionItem, mentionTrigger } from './mention-trigger'

const logo = elementOf('Logo dark', { kind: 'logo' })

function setup() {
  const picked: Mention[] = []
  const trigger = mentionTrigger({ getElements: () => [logo], onPick: (m) => picked.push(m) })
  return { trigger, picked }
}

describe('AC-40 the @ trigger plugs into Astryx ChatComposerInput', () => {
  it('opens on @, allows names with spaces and labels the menu', () => {
    const { trigger } = setup()
    expect(trigger).toMatchObject({
      character: '@',
      hasMultiWordQuery: true,
      menuLabel: 'Elements',
    })
    expect(String(trigger.emptySearchText)).toMatch(/No elements match/)
  })

  it('selecting reports the Mention and inserts an @Name badge token', () => {
    const { trigger, picked } = setup()
    const token = trigger.onSelect({ id: logo.id, label: logo.name, auxiliaryData: logo })
    expect(picked).toEqual([{ id: logo.id, kind: 'logo', name: 'Logo dark' }])
    expect(token).toMatchObject({ value: '@Logo dark', label: 'Logo dark', icon: 'sparkles' })
  })

  it('deserialize turns a known @Name back into a token, an unknown one into null', () => {
    const { trigger } = setup()
    expect(trigger.deserialize?.('@Logo dark')).toMatchObject({ value: '@Logo dark' })
    expect(trigger.deserialize?.('@Nobody')).toBeNull()
  })
})

describe('AC-42 a picker row shows the kind icon, name and kind label', () => {
  it('renders name and kind label', () => {
    const html = renderToStaticMarkup(<MentionItem element={logo} />)
    expect(html).toContain('Logo dark')
    expect(html).toContain('Logo')
    expect(html).toContain('data-kind="logo"')
  })
})
