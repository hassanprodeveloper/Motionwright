import { describe, expect, it } from 'vitest'
import { pack as video } from '../tools/packs/video'
import { pack as image } from '../tools/packs/image-design'
import { pack as logo } from '../tools/packs/logo'
import { pack as brand } from '../tools/packs/brand-kit'

describe('AC-5 pack skills', () => {
  /** Contract words only: tool names, sizes, attributes and thresholds the code also relies on. */
  const must: [typeof video, string[]][] = [
    [
      video,
      [
        'data-composition-id',
        'window.__timelines',
        '1080x1920',
        'video_render_draft',
        'video_verify',
      ],
    ],
    [
      image,
      [
        '1280x720',
        '168x94',
        'slides/01.html',
        'class="page"',
        '4.5:1',
        'image_export',
        'image_verify',
      ],
    ],
    [logo, ['16 px', 'viewBox', '<text>', 'logo_refine', 'logo_export', 'logo_verify']],
    [brand, ['primary', 'background', '4.5:1', 'brand_create', 'brand_apply']],
  ]
  it.each(must.map(([p, words]) => [p.manifest.id, p, words] as const))(
    '%s skill carries its rules',
    (_id, p, words) => {
      expect(p.skill.length).toBeLessThanOrEqual(6000)
      for (const w of words) expect(p.skill).toContain(w)
    },
  )
})
