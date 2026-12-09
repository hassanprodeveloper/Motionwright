import { describe, expect, it } from 'vitest'
import { GenerationSettings } from '@shared/generation'
import type { DestinationId } from '@shared/generation'
import { presetOf } from '@shared/presets'
import { buildContext } from '../generations/context'
import { settingsFromStartForm, startForm } from './start-form'

const names = (kind?: 'video' | 'image' | 'slider' | 'pdf'): string[] => {
  const form = startForm(undefined, [], kind)
  if (form.type !== 'form') throw new Error('not a form')
  return form.fields.map((f) => f.name)
}

describe('start form per kind', () => {
  it('shows description and style only for stills', () => {
    for (const kind of ['image', 'slider', 'pdf'] as const)
      expect(names(kind)).toEqual(['description', 'style'])
  })
  it('keeps every field for video, also when the kind is not given', () => {
    const all = ['description', 'style', 'voice', 'music', 'captions']
    expect(names('video')).toEqual(all)
    expect(names()).toEqual(all)
  })
  it('saves a still form without voice, music or captions', () => {
    const current = GenerationSettings.parse({ kind: 'image', destination: 'poster' })
    expect(settingsFromStartForm(current, { description: ' A poster ', style: '' })).toMatchObject({
      description: 'A poster',
      voice: null,
      music: null,
      captions: false,
    })
  })
})

const ctx = (kind: 'image' | 'slider' | 'pdf', destination: string, w: number, h: number) =>
  buildContext({
    generation: { title: 'T', kind, destination } as never,
    settings: GenerationSettings.parse({ kind, destination }),
    brief: '',
    decisions: [],
    feedback: [],
    preset: { ...presetOf(destination as DestinationId), canvas: { width: w, height: h } },
  })

describe('context line for stills', () => {
  it('states the canvas and the output of an image', () => {
    const t = ctx('image', 'poster', 1080, 1620)
    expect(t).toContain('Canvas: 1080x1620')
    expect(t).toMatch(/Deliverable: PNG/)
  })
  it('states the canvas per slide and the slide limit', () => {
    const t = ctx('slider', 'instagram-carousel', 1080, 1350)
    expect(t).toContain('Canvas: 1080x1350 per slide')
    expect(t).toMatch(/Slides: at most 10/)
  })
  it('states the canvas per page and the page limit', () => {
    const t = ctx('pdf', 'linkedin-document', 1080, 1350)
    expect(t).toContain('Canvas: 1080x1350 per page')
    expect(t).toMatch(/Pages: at most 20/)
  })
  it('does not call a still version a draft that waits for approval', () => {
    const t = buildContext({
      generation: { title: 'T', kind: 'image', destination: 'poster' },
      settings: GenerationSettings.parse({ kind: 'image', destination: 'poster' }),
      brief: '',
      decisions: [],
      feedback: [],
      versions: [{ id: 'v1', stage: 'final' }],
    })
    expect(t).not.toMatch(/not approved/)
  })
})
