import { EVEN_SAFE, SOURCES, appDefault, documented, safeAreaLimit } from './common'
import { DestinationPreset } from './schema'

export const linkedinPost = DestinationPreset.parse({
  id: 'linkedin-post',
  label: 'LinkedIn post',
  kind: 'image',
  canvas: { width: 1200, height: 628 },
  ratio: '1.91:1',
  formats: { deliverable: 'PNG' },
  maxBytes: 5_000_000,
  safeArea: EVEN_SAFE,
  limits: [
    documented(
      'ads image',
      'JPG, PNG or GIF, 5 MB, horizontal 1.91:1 recommended 1200x628',
      SOURCES.liImageAds,
    ),
    appDefault('organic post size', '1200x628 (ads size used: no official organic size)'),
    safeAreaLimit('5% on every side'),
  ],
  questions: [],
})
