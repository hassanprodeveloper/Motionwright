import { describe, expect, it } from 'vitest'
import { BRAND_BASICS_ID, brandBasicsForm, brandFromBasics } from './basics'

const good = {
  primary: '#112233',
  accent: '#ff5500',
  headingFont: 'Inter',
  bodyFont: 'Georgia',
  tone: 'Warm and direct',
  save: false,
  kitName: '',
}

describe('brandBasicsForm', () => {
  it('asks colours, fonts, tone and the save toggle with a name', () => {
    const form = brandBasicsForm('brand-basics-1')
    if (form.type !== 'form') throw new Error('not a form')
    expect(form.id.startsWith(BRAND_BASICS_ID)).toBe(true)
    expect(form.fields.map((f) => f.name)).toEqual([
      'primary',
      'accent',
      'headingFont',
      'bodyFont',
      'tone',
      'save',
      'kitName',
    ])
    expect(form.fields.find((f) => f.name === 'save')?.kind).toBe('toggle')
    expect(form.isSubmitted).toBe(false)
  })
})

describe('brandFromBasics', () => {
  it('turns valid answers into a kit input without saving by default', () => {
    const r = brandFromBasics(good)
    if (!r.ok) throw new Error(r.error)
    expect(r.save).toBe(false)
    expect(r.input.colors).toMatchObject({ primary: '#112233', accent: '#ff5500' })
    expect(r.input.fonts).toEqual({ heading: { family: 'Inter' }, body: { family: 'Georgia' } })
    expect(r.input.tone).toBe('Warm and direct')
  })

  it('falls back to a generic font and a neutral name when those are left empty', () => {
    const r = brandFromBasics({ ...good, headingFont: '', bodyFont: ' ' })
    if (!r.ok) throw new Error(r.error)
    expect(r.input.fonts.heading.family).toBe('sans-serif')
    expect(r.input.name).toBe('My brand')
  })

  it('needs a name when saving as a kit', () => {
    const r = brandFromBasics({ ...good, save: true, kitName: '  ' })
    expect(r).toEqual({ ok: false, error: expect.stringMatching(/name/i) })
    const named = brandFromBasics({ ...good, save: true, kitName: 'Acme' })
    expect(named).toMatchObject({ ok: true, save: true, input: { name: 'Acme' } })
  })

  it('returns a plain error for an invalid colour, never throws', () => {
    expect(brandFromBasics({ ...good, primary: 'blue' })).toEqual({
      ok: false,
      error: expect.stringMatching(/main colour.*#rrggbb/i),
    })
    expect(brandFromBasics({ ...good, accent: '#12' })).toEqual({
      ok: false,
      error: expect.stringMatching(/accent colour/i),
    })
    expect(brandFromBasics({ ...good, tone: 'x'.repeat(201) })).toMatchObject({ ok: false })
  })
})
