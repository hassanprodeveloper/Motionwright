import { describe, expect, it } from 'vitest'
import { GenerationSettings } from '@shared/generation'
import { settingsFromStartForm, startForm } from './start-form'

const current = GenerationSettings.parse({ kind: 'video', destination: 'youtube-video' })
const styleField = () => {
  const form = startForm()
  if (form.type !== 'form') throw new Error('not a form')
  const f = form.fields.find((x) => x.name === 'style')
  if (f?.kind !== 'select') throw new Error('no style select')
  return f
}

describe('start form style select', () => {
  it('lists No preference first, then every pack with its description and swatch', () => {
    const { options } = styleField()
    expect(options[0]).toEqual({ value: '', label: 'No preference' })
    const clean = options.find((o) => o.value === 'clean-motion')
    expect(clean).toMatchObject({ label: 'Clean motion' })
    expect(clean?.description).toBeTruthy()
    expect(clean?.swatch).toHaveLength(3)
    expect(options.some((o) => o.value === 'stickman')).toBe(true)
  })
  it('saves the chosen id, and drops an unknown id', () => {
    expect(settingsFromStartForm(current, { style: 'stickman' }).style).toBe('stickman')
    expect(settingsFromStartForm(current, { style: 'made-up' }).style).toBeNull()
    expect(settingsFromStartForm(current, { style: '' }).style).toBeNull()
  })
})
