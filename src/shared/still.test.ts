import { describe, expect, it } from 'vitest'
import { canvasOf } from './canvas'
import { presetOf } from './presets'
import { DESTINATIONS, kindOf } from './generation'
import { MessageBlock } from './blocks'
import { StillEvent, mediaOf } from './still'
import type { Media } from './still'
import { Version } from './version'

describe('canvasOf for stills', () => {
  it('has a size for every destination', () => {
    for (const d of DESTINATIONS) expect(canvasOf(d.id)).toBeDefined()
  })
  it('uses the preset sizes of spec 013', () => {
    expect(canvasOf('poster')).toEqual({ width: 1080, height: 1620 })
    expect(canvasOf('instagram-post')).toEqual({ width: 1080, height: 1350 })
    expect(canvasOf('linkedin-post')).toEqual({ width: 1200, height: 628 })
    expect(canvasOf('instagram-carousel')).toEqual({ width: 1080, height: 1350 })
    expect(canvasOf('linkedin-document')).toEqual({ width: 1080, height: 1350 })
    expect(canvasOf('youtube-video')).toEqual({ width: 1920, height: 1080 })
  })
  it('limits sliders to 10 slides and PDFs to 20 pages', () => {
    expect([
      presetOf('instagram-carousel').count?.appMax,
      presetOf('linkedin-document').count?.appMax,
    ]).toEqual([10, 20])
  })
  it('lists the poster as an image', () => expect(kindOf('poster')).toBe('image'))
})

describe('Version media', () => {
  const old = {
    id: 'v1',
    number: 1,
    stage: 'draft',
    createdAt: 'n',
    draftFile: 'versions/v1/draft.mp4',
  }
  it('parses an old record as video', () => {
    expect(mediaOf(Version.parse(old))).toBe('video')
    expect(Version.parse(old).outputFiles).toBeUndefined()
  })
  it('keeps media and output files for stills', () => {
    const v = Version.parse({
      ...old,
      stage: 'final',
      media: 'slider',
      outputFiles: ['versions/v1/slide-01.png'],
    })
    expect([v.media, v.outputFiles]).toEqual(['slider', ['versions/v1/slide-01.png']])
  })
})

describe('result block for stills', () => {
  const block = {
    type: 'result',
    id: 'r',
    stage: 'final',
    versionId: 'v1',
    file: 'a.png',
    width: 1,
    height: 1,
  }
  it('defaults to video and accepts media and files', () => {
    expect(mediaOf(MessageBlock.parse(block) as { media?: Media })).toBe('video')
    expect(MessageBlock.parse({ ...block, media: 'pdf', files: ['a.png', 'b.png'] })).toMatchObject(
      { media: 'pdf', files: ['a.png', 'b.png'] },
    )
  })
})

describe('StillEvent', () => {
  it('accepts progress, done and error', () => {
    expect(StillEvent.safeParse({ type: 'progress', index: 3, total: 8 }).success).toBe(true)
    expect(StillEvent.safeParse({ type: 'done', files: ['a.png'], output: 'a.png' }).success).toBe(
      true,
    )
    expect(StillEvent.safeParse({ type: 'error', error: 'x' }).success).toBe(true)
    expect(StillEvent.safeParse({ type: 'done', files: [], output: 'a.png' }).success).toBe(false)
  })
})
