import { describe, expect, it } from 'vitest'
import { PRESETS, presetOf } from '@shared/presets'
import { buildContext } from '../generations/context'
import { destinationBlock } from './context'

describe('destinationBlock', () => {
  it('describes a Reel with canvas, app limit, safe area and status words', () => {
    const t = destinationBlock(presetOf('instagram-reel'))
    expect(t).toContain('Destination preset: Instagram Reel')
    expect(t).toContain('Canvas: 1080x1920')
    expect(t).toContain('Length: at most 90 seconds')
    expect(t).toContain('app default, not confirmed by the platform')
    expect(t).toMatch(/Safe area: .*top 12%.*bottom 20%/)
    expect(t).toContain('MP4')
  })
  it('states the count limit for sliders and PDFs per slide or page', () => {
    expect(destinationBlock(presetOf('instagram-carousel'))).toContain(
      'Canvas: 1080x1350 per slide',
    )
    expect(destinationBlock(presetOf('instagram-carousel'))).toContain('Slides: at most 10')
    expect(destinationBlock(presetOf('linkedin-document'))).toContain('Canvas: 1080x1350 per page')
    expect(destinationBlock(presetOf('linkedin-document'))).toContain('Pages: at most 20')
  })
  it('marks documented limits with their source and unverified ones as defaults', () => {
    const t = destinationBlock(presetOf('youtube-short'))
    expect(t).toContain('documented')
    expect(t).toContain('https://support.google.com/youtube/answer/10059070')
    expect(t).toContain('app default')
  })
  it('includes the format notes', () => {
    expect(destinationBlock(presetOf('instagram-post'))).toContain('JPEG only')
  })
})

describe('buildContext with a preset', () => {
  const base = {
    generation: { title: 'T', kind: 'video', destination: 'youtube-short' },
    settings: {
      kind: 'video',
      destination: 'youtube-short',
      description: '',
      style: null,
      voice: null,
      music: null,
      captions: false,
      brandKitId: null,
      research: false,
    },
    brief: '',
    decisions: [],
    feedback: [],
  } as const
  it('adds the block and stays inside the size cap with long feedback', () => {
    const feedback = Array.from({ length: 400 }, (_, i) => `Correction ${i} with some detail`)
    const text = buildContext({ ...base, preset: presetOf('youtube-short'), feedback })
    expect(text).toContain('Destination preset: YouTube Short')
    expect(text.length).toBeLessThanOrEqual(6000)
  })
  it('every preset block fits well inside the cap', () => {
    for (const p of PRESETS) expect(destinationBlock(p).length).toBeLessThan(1500)
  })
})
