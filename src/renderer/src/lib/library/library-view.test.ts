import { describe, expect, it } from 'vitest'
import { elementOf } from './fixtures'
import {
  acceptFor,
  deleteElementPrompt,
  elementActions,
  voiceSections,
  elementFacts,
  importMessage,
  libraryTabs,
  mentionHint,
} from './library-view'

describe('AC-45 library view-model', () => {
  it('six tabs with counts', () => {
    const tabs = libraryTabs([elementOf('A'), elementOf('B'), elementOf('F', { kind: 'font' })])
    expect(tabs.map((t) => [t.kind, t.count])).toEqual([
      ['image', 2],
      ['logo', 0],
      ['font', 1],
      ['voice', 0],
      ['music', 0],
      ['video', 0],
    ])
    expect(tabs[0]?.label).toBe('Images')
  })

  it('accept lists the allowed extensions of the kind', () => {
    expect(acceptFor('font')).toBe('.ttf,.otf,.woff2')
  })

  it('import messages: added, partly refused, nothing, cancelled', () => {
    const a = elementOf('A')
    const bad = { name: 'x.txt', reason: 'x.txt is not a supported image.' }
    expect(importMessage('image', { added: [a, a], rejected: [] })).toBe('Added 2 images')
    expect(importMessage('image', { added: [a], rejected: [bad] })).toBe(
      'Added 1 image. 1 file was not added: x.txt is not a supported image.',
    )
    expect(importMessage('font', { added: [], rejected: [bad] })).toBe(
      'Nothing was added: x.txt is not a supported image.',
    )
    expect(importMessage('image', { added: [], rejected: [] })).toBeUndefined()
  })

  it('delete prompt mentions usage only when used', () => {
    const el = elementOf('Logo')
    expect(deleteElementPrompt(el, 0).body).not.toMatch(/mention/i)
    expect(deleteElementPrompt(el, 3).body).toMatch(/3 messages mention it/)
  })

  it('facts and mention hint', () => {
    expect(elementFacts(elementOf('M', { kind: 'music', bytes: 1_258_291, seconds: 42 }))).toBe(
      '1.2 MB · 0:42',
    )
    expect(mentionHint({ name: 'Logo dark' })).toBe('@Logo dark')
  })
})

describe('AC-52 the Voices tab lists recordings and pack voices', () => {
  const rec = elementOf('My narration', { kind: 'voice' })
  const arlo = elementOf('Arlo', { kind: 'voice', id: 'pack-arlo', source: 'pack' })

  it('splits recordings and pack voices; offers the pack install only when missing', () => {
    expect(voiceSections([rec, arlo, elementOf('Hero')], true)).toEqual({
      recordings: [rec],
      pack: [arlo],
      showPackInstall: false,
    })
    expect(voiceSections([rec], false).showPackInstall).toBe(true)
  })

  it('pack voices only play and mention', () => {
    expect(elementActions(arlo)).toEqual(['play', 'mention'])
    expect(elementActions(rec)).toEqual(['play', 'mention', 'rename', 'tags', 'delete'])
  })
})
