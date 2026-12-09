import { SOURCES, VERTICAL_SAFE, appDefault, documented, safeAreaLimit } from './common'
import { DestinationPreset } from './schema'

export const youtubeShort = DestinationPreset.parse({
  id: 'youtube-short',
  label: 'YouTube Short',
  kind: 'video',
  canvas: { width: 1080, height: 1920 },
  ratio: '9:16',
  formats: { deliverable: 'MP4 (H.264, AAC)', previewMime: 'video/mp4' },
  duration: { min: 1, max: 180, appMax: 180 },
  fps: 30,
  safeArea: VERTICAL_SAFE,
  limits: [
    documented('length', 'up to 3 minutes, vertical, up to 1080p', SOURCES.ytShort),
    appDefault('frame rate', '30 fps (app default)'),
    safeAreaLimit('top 12%, bottom 20%, sides 6%'),
  ],
  questions: [
    { id: 'hook', label: 'Opening hook line', kind: 'text' },
    { id: 'loop', label: 'Make it loop', kind: 'toggle' },
  ],
})
