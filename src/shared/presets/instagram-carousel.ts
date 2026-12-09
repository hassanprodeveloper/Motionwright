import { EVEN_SAFE, SOURCES, documented, safeAreaLimit } from './common'
import { DestinationPreset } from './schema'

export const instagramCarousel = DestinationPreset.parse({
  id: 'instagram-carousel',
  label: 'Instagram carousel',
  kind: 'slider',
  canvas: { width: 1080, height: 1350 },
  ratio: '4:5',
  formats: { deliverable: 'PNG per slide' },
  count: { min: 1, max: 20, appMax: 10 },
  maxBytes: 8_000_000,
  safeArea: EVEN_SAFE,
  limits: [
    documented(
      'carousel',
      "up to 20 images or videos, all cropped to the first item's ratio (API only)",
      SOURCES.igPublishing,
    ),
    safeAreaLimit('5% on every side'),
  ],
  questions: [
    { id: 'slides', label: 'Number of slides', kind: 'number' },
    { id: 'swipeCue', label: 'Add a swipe cue', kind: 'toggle' },
  ],
  notes: [
    "Instagram's publishing API accepts JPEG only; the app in your phone also accepts PNG (unverified).",
  ],
})
