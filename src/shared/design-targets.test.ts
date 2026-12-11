import { describe, expect, it } from 'vitest'
import {
  DESIGN_TARGETS,
  DesignTargetId,
  KeepOut,
  SafeInsets,
  TARGETS,
  TargetId,
  VIDEO_TARGETS,
  VideoTargetId,
  targetOf,
} from './design-targets'

const size = (t: { canvas: { width: number; height: number } }) =>
  `${t.canvas.width}x${t.canvas.height}`

describe('AC-8 one destination registry', () => {
  it('has the agreed image canvases', () => {
    expect(Object.fromEntries(Object.values(DESIGN_TARGETS).map((t) => [t.id, size(t)]))).toEqual({
      'youtube-thumbnail': '1280x720',
      poster: '1080x1620',
      'ad-square': '1080x1080',
      'ad-landscape': '1200x628',
      'ad-vertical': '1080x1920',
      'instagram-post': '1080x1350',
      'instagram-story': '1080x1920',
      'instagram-carousel': '1080x1350',
      'linkedin-post': '1200x628',
      'linkedin-document': '1080x1350',
    })
  })
  it('has every video destination W6 had, with lengths and fps', () => {
    expect(
      Object.fromEntries(Object.values(VIDEO_TARGETS).map((t) => [t.id, [size(t), t.maxSeconds]])),
    ).toEqual({
      'youtube-video': ['1920x1080', 180],
      'youtube-short': ['1080x1920', 180],
      'instagram-reel': ['1080x1920', 90],
      'instagram-story-video': ['1080x1920', 60],
      'tiktok-video': ['1080x1920', 180],
      'video-ad': ['1920x1080', 60],
      'square-video': ['1080x1080', 120],
    })
    for (const t of Object.values(VIDEO_TARGETS)) expect(t.fps).toBe(30)
  })
  it('ids are unique across images and videos, keys match ids, schemas parse', () => {
    const ids = TARGETS.map((t) => t.id)
    expect(new Set(ids).size).toBe(DesignTargetId.options.length + VideoTargetId.options.length)
    for (const t of TARGETS) {
      expect(TargetId.parse(t.id)).toBe(t.id)
      expect(targetOf(t.id)).toBe(t)
      SafeInsets.parse(t.safe)
      t.keepOut.forEach((k) => KeepOut.parse(k))
    }
  })
  it('keeps the YouTube length badge clear and tall formats in vertical safe areas', () => {
    expect(DESIGN_TARGETS['youtube-thumbnail'].keepOut[0]).toMatchObject({ x: 0.82, y: 0.84 })
    for (const id of ['instagram-story', 'ad-vertical'] as const)
      expect(DESIGN_TARGETS[id].safe).toMatchObject({ top: 0.12, bottom: 0.2 })
    expect(VIDEO_TARGETS['tiktok-video'].safe).toMatchObject({ top: 0.12, bottom: 0.2 })
    expect(DESIGN_TARGETS.poster.safe).toMatchObject({ top: 0.05 })
  })
  it('pdf only for linkedin-document; carousel up to 10 slides, document up to 20 pages', () => {
    for (const t of Object.values(DESIGN_TARGETS))
      expect(t.formats.includes('pdf')).toBe(t.id === 'linkedin-document')
    expect(DESIGN_TARGETS['instagram-carousel']).toMatchObject({ layout: 'slides', maxPages: 10 })
    expect(DESIGN_TARGETS['linkedin-document']).toMatchObject({ layout: 'pages', maxPages: 20 })
  })
  it('marks only values read on official pages as verified', () => {
    const verified = TARGETS.filter((t) => t.verified)
      .map((t) => t.id)
      .sort()
    expect(verified).toEqual(
      [
        'instagram-carousel',
        'instagram-post',
        'linkedin-document',
        'youtube-short',
        'youtube-video',
      ].sort(),
    )
  })
})
