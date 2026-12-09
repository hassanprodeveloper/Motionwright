import { EVEN_SAFE, appDefault, safeAreaLimit } from './common'
import { DestinationPreset } from './schema'

export const poster = DestinationPreset.parse({
  id: 'poster',
  label: 'Poster',
  kind: 'image',
  canvas: { width: 1080, height: 1620 },
  ratio: '2:3',
  formats: { deliverable: 'PNG' },
  safeArea: EVEN_SAFE,
  limits: [
    appDefault('size', '1080x1620 (app size: a poster has no platform)'),
    safeAreaLimit('5% on every side'),
  ],
  questions: [],
})
