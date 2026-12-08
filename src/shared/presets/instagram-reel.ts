import { SOURCES, VERTICAL_SAFE, appDefault, documented, safeAreaLimit } from './common'
import { DestinationPreset } from './schema'

export const instagramReel = DestinationPreset.parse({
  id: 'instagram-reel',
  label: 'Instagram Reel',
  kind: 'video',
  canvas: { width: 1080, height: 1920 },
  ratio: '9:16',
  formats: { deliverable: 'MP4 (H.264, AAC)', previewMime: 'video/mp4' },
  duration: { min: 3, max: 90, appMax: 90, maxStatus: 'unverified' },
  fps: 30,
  maxBytes: 300_000_000,
  safeArea: VERTICAL_SAFE,
  limits: [
    documented(
      'publishing API',
      '3 s to 15 min, 23 to 60 fps, H.264 or HEVC, AAC, 300 MB, max width 1920 (API only)',
      SOURCES.igMedia,
    ),
    appDefault('length in the app', "90 s (app default: Instagram's own page could not be read)"),
    appDefault('frame rate', '30 fps (app default)'),
    safeAreaLimit('top 12%, bottom 20%, sides 6%'),
  ],
  questions: [
    { id: 'hook', label: 'Opening hook line', kind: 'text' },
    { id: 'loop', label: 'Make it loop', kind: 'toggle' },
  ],
})
