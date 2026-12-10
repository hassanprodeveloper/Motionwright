import { describe, expect, it } from 'vitest'
import { BrandKit } from '@shared/brand'
import {
  deleteBrandPrompt,
  draftFromKit,
  emptyDraft,
  fontFaceCss,
  fontFamilyCss,
  inputFromDraft,
  kitProblems,
  previewStyle,
  styleLabel,
  updatedLabel,
  lastChangeLabel,
  voiceUnavailable,
} from './brand-view'

const kit: BrandKit = {
  id: crypto.randomUUID(),
  name: 'Acme',
  colors: {
    primary: '#112233',
    secondary: '#445566',
    accent: '#ff5500',
    background: '#ffffff',
    text: '#000000',
  },
  fonts: { heading: { family: 'Inter', asset: 'heading.woff2' }, body: { family: 'Georgia' } },
  logo: { file: 'logo.png', width: 10, height: 10 },
  style: 'stickman',
  voice: null,
  tone: 'Warm',
  createdAt: 'a',
  updatedAt: 'b',
}

describe('kit drafts', () => {
  it('starts from a valid-looking empty draft with no name', () => {
    const d = emptyDraft()
    expect(d.name).toBe('')
    expect(kitProblems(d)).toEqual(['Enter a name.'])
  })

  it('round-trips a kit through a draft and back to the input the contract wants', () => {
    const d = draftFromKit(kit)
    expect(d.headingFamily).toBe('Inter')
    const input = inputFromDraft(d)
    expect(input).toMatchObject({ name: 'Acme', style: 'stickman', voice: null, tone: 'Warm' })
    expect(input.fonts).toEqual({ heading: { family: 'Inter' }, body: { family: 'Georgia' } })
  })

  it('opens a kit that named a removed preset voice as "voice no longer available" until one is chosen', () => {
    const old = BrandKit.parse({ ...kit, voice: { id: 'af_heart', speed: 1 } })
    const d = draftFromKit(old)
    expect(d.voiceId).toBe('')
    expect(voiceUnavailable(d)).toBe(true)
    expect(voiceUnavailable({ ...d, voiceId: 'sample:arlo' })).toBe(false)
    expect(voiceUnavailable(draftFromKit(kit))).toBe(false)
    expect(inputFromDraft(d).voice).toBeNull()
  })

  it('says why Save is disabled: empty name and each invalid colour, in plain words', () => {
    const d = { ...emptyDraft(), name: '  ', primary: '#12', accent: 'red' }
    expect(kitProblems(d)).toEqual([
      'Enter a name.',
      'Main colour must look like #rrggbb.',
      'Accent colour must look like #rrggbb.',
    ])
    expect(kitProblems({ ...d, name: 'Ok', primary: '#112233', accent: '#ff5500' })).toEqual([])
  })

  it('also checks the font names and the tone length', () => {
    const d = { ...draftFromKit(kit), headingFamily: ' ', tone: 'x'.repeat(201) }
    expect(kitProblems(d)).toEqual([
      'Enter a heading font name.',
      'Keep the tone under 200 characters.',
    ])
  })
})

describe('preview', () => {
  it('uses the draft colours and the fonts in order, with a generic fallback', () => {
    const style = previewStyle(draftFromKit(kit))
    expect(style).toMatchObject({ background: '#ffffff', color: '#000000' })
    expect(fontFamilyCss('Inter')).toBe('"Inter", sans-serif')
    expect(fontFamilyCss('Say "hi"')).toBe('"Say hi", sans-serif')
  })

  it('falls back to neutral colours while a colour is invalid, so the preview never breaks', () => {
    const style = previewStyle({ ...draftFromKit(kit), background: 'nope' })
    expect(style.background).not.toBe('nope')
  })
})

describe('labels', () => {
  it('names the style, or says there is none', () => {
    expect(styleLabel(null, [{ id: 'stickman', name: 'Stickman' }])).toBe('No style')
    expect(styleLabel('stickman', [{ id: 'stickman', name: 'Stickman' }])).toBe('Stickman')
    expect(styleLabel('gone', [])).toBe('No style')
  })

  it('delete says how many generations use the kit and that they keep their own copy', () => {
    const none = deleteBrandPrompt('Acme', 0)
    expect(none.title).toBe('Delete "Acme"?')
    expect(none.body).toMatch(/trash/i)
    const some = deleteBrandPrompt('Acme', 2)
    expect(some.body).toMatch(/2 generations use it/)
    expect(some.body).toMatch(/keep their own copy/i)
    expect(some.body).toMatch(/look the same/i)
    expect(deleteBrandPrompt('Acme', 1).body).toMatch(/1 generation uses it/)
  })

  it('delete says how many collections use the kit and what happens to them', () => {
    const p = deleteBrandPrompt('Acme', 0, 2)
    expect(p.body).toMatch(/used by 2 collections/i)
    expect(p.body).toMatch(/new items in them will have no kit/i)
    expect(deleteBrandPrompt('Acme', 1, 1).body).toMatch(/used by 1 collection;/i)
    expect(deleteBrandPrompt('Acme', 0, 0).body).not.toMatch(/collection/)
  })
})

describe('fontFaceCss', () => {
  it('declares the uploaded font under the family name and cannot be broken out of', () => {
    expect(fontFaceCss('Inter', 'app-media://brand/x/heading.woff2')).toBe(
      '@font-face { font-family: "Inter"; src: url("app-media://brand/x/heading.woff2"); }',
    )
    expect(fontFaceCss('A"}body{x', 'app-media://b/f.woff2')).not.toContain('}body')
  })
})

describe('updatedLabel', () => {
  it('formats the update date like the card design', () => {
    expect(updatedLabel('2026-12-01T12:00:00.000Z')).toBe('Updated Dec 01, 2026')
  })
  it('gives nothing for a date it cannot read', () => {
    expect(updatedLabel('not a date')).toBe('')
  })
})

describe('lastChangeLabel', () => {
  it('formats the last change date for a draft card', () => {
    expect(lastChangeLabel('2026-12-10T12:00:00.000Z')).toBe('Last change Dec 10, 2026')
  })
  it('gives nothing for a date it cannot read', () => {
    expect(lastChangeLabel('nope')).toBe('')
  })
})
