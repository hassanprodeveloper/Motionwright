import { EVEN_SAFE, SOURCES, documented, safeAreaLimit } from './common'
import { DestinationPreset } from './schema'

export const youtubeVideo = DestinationPreset.parse({
  id: 'youtube-video',
  label: 'YouTube video',
  kind: 'video',
  canvas: { width: 1920, height: 1080 },
  ratio: '16:9',
  formats: { deliverable: 'MP4 (H.264, AAC)', previewMime: 'video/mp4' },
  duration: { min: 1, max: 900, appMax: 180 },
  fps: 30,
  safeArea: EVEN_SAFE,
  limits: [
    documented('format', 'MP4, H.264 High, AAC-LC stereo 48 kHz, 16:9 standard', SOURCES.ytUpload),
    documented('length', '15 minutes without verification, up to 12 hours', SOURCES.ytLength),
    safeAreaLimit('5% on every side'),
  ],
  questions: [{ id: 'chapters', label: 'Chapter list (one per line)', kind: 'text' }],
})
