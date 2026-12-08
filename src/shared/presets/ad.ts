import { EVEN_SAFE, appDefault, safeAreaLimit } from './common'
import { DestinationPreset } from './schema'

export const ad = DestinationPreset.parse({
  id: 'ad',
  label: 'Ad',
  kind: 'video',
  canvas: { width: 1920, height: 1080 },
  ratio: '16:9',
  formats: { deliverable: 'MP4 (H.264, AAC)', previewMime: 'video/mp4' },
  duration: { min: 1, max: 60, appMax: 60, maxStatus: 'unverified' },
  fps: 30,
  safeArea: EVEN_SAFE,
  limits: [
    appDefault('size and length', '1920x1080, up to 60 s (app default: an ad has no one platform)'),
    safeAreaLimit('5% on every side'),
  ],
  questions: [],
})
