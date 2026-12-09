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

const A = '3f2b8c1e-5d6a-4b7c-9e8f-0a1b2c3d4e5f'
const entry = (id: string, name: string) => ({
  id,
  name,
  file: 'a.mp3',
  seconds: 5,
  createdAt: 'x',
  source: 'upload' as const,
})
const choices = {
  presets: [
    {
      id: 'af_heart',
      label: 'Heart',
      language: 'English (US)',
      license: 'Apache-2.0',
      commercialUse: true,
    },
  ],
  samples: [],
  recordings: [entry(A, 'Mine')],
  tracks: [entry(A, 'Loop')],
}
const field = (name: string, c = choices) => {
  const form = startForm(c)
  if (form.type !== 'form') throw new Error('not a form')
  return form.fields.find((x) => x.name === name)
}

describe('start form sound choices', () => {
  it('lists No voiceover, presets and recordings; None, Generated music and tracks', () => {
    const voice = field('voice')
    if (voice?.kind !== 'select') throw new Error('no voice select')
    expect(voice.options.map((o) => o.value)).toEqual(['', 'af_heart', `rec:${A}`])
    const music = field('music')
    if (music?.kind !== 'select') throw new Error('no music select')
    expect(music.options.map((o) => o.value)).toEqual(['', 'generated', `track:${A}`])
  })

  it('still offers No voiceover and generated music with nothing installed (never a dead end)', () => {
    const voice = field('voice', { presets: [], samples: [], recordings: [], tracks: [] })
    if (voice?.kind !== 'select') throw new Error('no voice select')
    expect(voice.options.map((o) => o.value)).toEqual([''])
    const music = field('music', { presets: [], samples: [], recordings: [], tracks: [] })
    if (music?.kind !== 'select') throw new Error('no music select')
    expect(music.options.map((o) => o.value)).toEqual(['', 'generated'])
  })

  it('has a Captions toggle that starts on', () => {
    expect(field('captions')).toMatchObject({ kind: 'toggle', defaultOn: true })
  })
})

describe('start form sound settings', () => {
  it('saves valid ids and drops unknown ones', () => {
    const s = settingsFromStartForm(
      current,
      { voice: `rec:${A}`, music: `track:${A}`, captions: true },
      choices,
    )
    expect(s).toMatchObject({ voice: `rec:${A}`, music: `track:${A}`, captions: true })
    const bad = settingsFromStartForm(
      current,
      { voice: 'zz_nobody', music: 'track:nope', captions: true },
      choices,
    )
    expect(bad).toMatchObject({ voice: null, music: null, captions: false })
  })

  it('turns captions on only with a voice and when the toggle is on', () => {
    expect(
      settingsFromStartForm(current, { voice: 'af_heart', captions: true }, choices).captions,
    ).toBe(true)
    expect(
      settingsFromStartForm(current, { voice: 'af_heart', captions: false }, choices).captions,
    ).toBe(false)
    expect(settingsFromStartForm(current, { voice: '', captions: true }, choices).captions).toBe(
      false,
    )
  })

  it('still reads the old music toggle', () => {
    expect(settingsFromStartForm(current, { music: true }, choices).music).toBe('generated')
  })
})
