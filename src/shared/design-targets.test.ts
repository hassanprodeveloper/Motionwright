import { describe, expect, it } from 'vitest'
import {
  DESIGN_TARGETS,
  DesignTargetId,
  KeepOut,
  SafeInsets,
  VIDEO_TARGETS,
} from './design-targets'

describe('AC-8 design targets', () => {
  it('has the agreed canvases', () => {
    const sizes = Object.fromEntries(
      Object.values(DESIGN_TARGETS).map((t) => [t.id, `${t.canvas.width}x${t.canvas.height}`]),
    )
    expect(sizes).toEqual({
      'youtube-thumbnail': '1280x720',
      poster: '1080x1620',
      'ad-square': '1080x1080',
      'ad-landscape': '1200x628',
      'ad-vertical': '1080x1920',
      'instagram-post': '1080x1350',
      'instagram-story': '1080x1920',
      'linkedin-post': '1200x628',
      carousel: '1080x1350',
      'pdf-post': '1080x1350',
    })
  })
  it('keys match ids and every safe area / keep-out parses', () => {
    for (const id of DesignTargetId.options) {
      const t = DESIGN_TARGETS[id]
      expect(t.id).toBe(id)
      SafeInsets.parse(t.safe)
      t.keepOut.forEach((k) => KeepOut.parse(k))
    }
  })
  it('keeps the YouTube length badge clear and vertical formats in story safe areas', () => {
    expect(DESIGN_TARGETS['youtube-thumbnail'].keepOut[0]).toMatchObject({ x: 0.82, y: 0.84 })
    expect(DESIGN_TARGETS['instagram-story'].safe).toMatchObject({ top: 0.14, bottom: 0.2 })
  })
  it('pdf only for pdf-post; carousel slides up to 10, pdf pages up to 20', () => {
    for (const t of Object.values(DESIGN_TARGETS))
      expect(t.formats.includes('pdf')).toBe(t.id === 'pdf-post')
    expect(DESIGN_TARGETS.carousel).toMatchObject({ layout: 'slides', maxPages: 10 })
    expect(DESIGN_TARGETS['pdf-post']).toMatchObject({ layout: 'pages', maxPages: 20 })
  })
  it('video targets carry fps and a length limit', () => {
    expect(VIDEO_TARGETS['youtube-short']).toMatchObject({
      canvas: { width: 1080, height: 1920 },
      maxSeconds: 60,
      fps: 30,
    })
  })
})
