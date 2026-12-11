import type { DesignTarget, DesignTargetId, SafeInsets } from './design-targets'

/** Image targets of the registry (`design-targets.ts`). Values carried over from spec 013 / W6's presets. */
export const EVEN_INSETS: SafeInsets = { top: 0.05, right: 0.05, bottom: 0.05, left: 0.05 }
/** Tall formats: platform buttons and captions cover the top and bottom (app default). */
export const VERTICAL_INSETS: SafeInsets = { top: 0.12, right: 0.06, bottom: 0.2, left: 0.06 }

const still = (
  id: DesignTargetId,
  label: string,
  width: number,
  height: number,
  more: Partial<DesignTarget> = {},
): DesignTarget => ({
  id,
  media: 'still',
  label,
  canvas: { width, height },
  safe: height >= width * 1.7 ? VERTICAL_INSETS : EVEN_INSETS,
  keepOut: [],
  verified: false,
  layout: 'single',
  maxPages: 1,
  formats: ['png', 'jpg'],
  ...more,
})

export const DESIGN_TARGETS: Record<DesignTargetId, DesignTarget> = {
  'youtube-thumbnail': still('youtube-thumbnail', 'YouTube thumbnail', 1280, 720, {
    keepOut: [{ label: 'video length badge', x: 0.82, y: 0.84, w: 0.18, h: 0.16 }],
    maxBytes: 2_000_000,
  }),
  poster: still('poster', 'Poster', 1080, 1620),
  'ad-square': still('ad-square', 'Square ad', 1080, 1080),
  'ad-landscape': still('ad-landscape', 'Landscape ad', 1200, 628),
  'ad-vertical': still('ad-vertical', 'Vertical ad', 1080, 1920),
  'instagram-post': still('instagram-post', 'Instagram post', 1080, 1350, {
    verified: true,
    maxBytes: 8_000_000,
  }),
  'instagram-story': still('instagram-story', 'Instagram story (image)', 1080, 1920),
  'instagram-carousel': still('instagram-carousel', 'Instagram carousel', 1080, 1350, {
    layout: 'slides',
    maxPages: 10,
    verified: true,
    maxBytes: 8_000_000,
  }),
  'linkedin-post': still('linkedin-post', 'LinkedIn post', 1200, 628, { maxBytes: 5_000_000 }),
  'linkedin-document': still('linkedin-document', 'LinkedIn document (PDF)', 1080, 1350, {
    layout: 'pages',
    maxPages: 20,
    formats: ['pdf'],
    verified: true,
    maxBytes: 100_000_000,
  }),
}
