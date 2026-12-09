import { EVEN_SAFE, SOURCES, documented, safeAreaLimit } from './common'
import { DestinationPreset } from './schema'

export const instagramPost = DestinationPreset.parse({
  id: 'instagram-post',
  label: 'Instagram post',
  kind: 'image',
  canvas: { width: 1080, height: 1350 },
  ratio: '4:5',
  formats: { deliverable: 'PNG' },
  maxBytes: 8_000_000,
  safeArea: EVEN_SAFE,
  limits: [
    documented(
      'publishing API',
      'JPEG only, 8 MB, ratio 4:5 to 1.91:1, width 320 to 1440, sRGB (API only)',
      SOURCES.igMedia,
    ),
    safeAreaLimit('5% on every side'),
  ],
  questions: [],
  notes: [
    "Instagram's publishing API accepts JPEG only; the app in your phone also accepts PNG (unverified).",
  ],
})
