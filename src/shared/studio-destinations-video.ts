import {
  DESTINATION_SOURCES as S,
  Destination,
  EVEN_SAFE,
  VERTICAL_SAFE,
  appDefault,
  documented,
} from './studio-destinations'

const MP4 = 'MP4 (H.264, AAC)'
const vertical = { width: 1080, height: 1920 }
const landscape = { width: 1920, height: 1080 }
const tallSafe = appDefault(
  'safe area',
  'top 12%, bottom 20%, sides 6% (app default: no platform publishes one)',
)
const evenSafe = appDefault(
  'safe area',
  '5% on every side (app default: no platform publishes one)',
)

/** Video destinations (spec 052). Values carried over from spec 013; new ones stay `unverified` until read. */
export const VIDEO_DESTINATIONS: readonly Destination[] = [
  {
    id: 'youtube-video',
    label: 'YouTube video',
    platform: 'youtube',
    kind: 'video',
    canvas: landscape,
    ratio: '16:9',
    deliverable: MP4,
    maxSeconds: 180,
    fps: 30,
    safeArea: EVEN_SAFE,
    limits: [
      documented('format', 'MP4, H.264 High, AAC-LC stereo 48 kHz, 16:9 standard', S.ytUpload),
      documented('length', '15 minutes without verification, up to 12 hours', S.ytLength),
      evenSafe,
    ],
    notes: ['Chapters in the description need at least three timestamps starting at 0:00.'],
  },
  {
    id: 'youtube-short',
    label: 'YouTube Short',
    platform: 'youtube',
    kind: 'video',
    canvas: vertical,
    ratio: '9:16',
    deliverable: MP4,
    maxSeconds: 180,
    fps: 30,
    safeArea: VERTICAL_SAFE,
    limits: [documented('length', 'up to 3 minutes, vertical, up to 1080p', S.ytShort), tallSafe],
    notes: [],
  },
  {
    id: 'instagram-reel',
    label: 'Instagram Reel',
    platform: 'instagram',
    kind: 'video',
    canvas: vertical,
    ratio: '9:16',
    deliverable: MP4,
    maxSeconds: 90,
    fps: 30,
    maxBytes: 300_000_000,
    safeArea: VERTICAL_SAFE,
    limits: [
      documented(
        'publishing API',
        '3 s to 15 min, 23 to 60 fps, H.264 or HEVC, AAC, 300 MB (API only)',
        S.igMedia,
      ),
      appDefault('length in the app', '90 s (app default)'),
      tallSafe,
    ],
    notes: [],
  },
  {
    id: 'instagram-story',
    label: 'Instagram Story',
    platform: 'instagram',
    kind: 'video',
    canvas: vertical,
    ratio: '9:16',
    deliverable: MP4,
    maxSeconds: 60,
    fps: 30,
    safeArea: VERTICAL_SAFE,
    limits: [
      appDefault('length', '60 s per story (app default, not read on an official page)'),
      tallSafe,
    ],
    notes: ['A still story can be made as a 1080x1920 image with the image tools.'],
  },
  {
    id: 'tiktok-video',
    label: 'TikTok video',
    platform: 'tiktok',
    kind: 'video',
    canvas: vertical,
    ratio: '9:16',
    deliverable: MP4,
    maxSeconds: 180,
    fps: 30,
    safeArea: VERTICAL_SAFE,
    limits: [
      appDefault(
        'size and length',
        '1080x1920, up to 180 s (app default, not read on an official page)',
      ),
      tallSafe,
    ],
    notes: [],
  },
  {
    id: 'ad-landscape',
    label: 'Video ad (landscape)',
    platform: 'ads',
    kind: 'video',
    canvas: landscape,
    ratio: '16:9',
    deliverable: MP4,
    maxSeconds: 60,
    fps: 30,
    safeArea: EVEN_SAFE,
    limits: [
      appDefault(
        'size and length',
        '1920x1080, up to 60 s (app default: an ad has no one platform)',
      ),
      evenSafe,
    ],
    notes: [],
  },
].map((d) => Destination.parse(d))
