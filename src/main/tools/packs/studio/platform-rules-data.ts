import type { TargetId } from './targets'
import { SOURCES as S, appDefault, documented } from './platform-rules'
import type { PlatformRules } from './platform-rules'

const MP4 = 'MP4 (H.264, AAC)'
const JPEG_ONLY =
  "Instagram's publishing API accepts JPEG only; the phone app also accepts PNG (unverified)."
const noRules = (platform: PlatformRules['platform'], deliverable: string): PlatformRules => ({
  platform,
  deliverable,
  limits: [appDefault('size', 'app default: no single platform page applies')],
  notes: [],
})

/** Platform rules for every target id (complete by construction: a new W5 target is a type error here). */
export const PLATFORM_RULES: Record<TargetId, PlatformRules> = {
  'youtube-video': {
    platform: 'youtube',
    deliverable: MP4,
    limits: [
      documented('format', 'MP4, H.264 High, AAC-LC stereo 48 kHz, 16:9 standard', S.ytUpload),
      documented('length', '15 minutes without verification, up to 12 hours', S.ytLength),
    ],
    notes: ['Chapters in the description need at least three timestamps starting at 0:00.'],
  },
  'youtube-short': {
    platform: 'youtube',
    deliverable: MP4,
    limits: [documented('length', 'up to 3 minutes, vertical, up to 1080p', S.ytShort)],
    notes: [],
  },
  'youtube-thumbnail': {
    platform: 'youtube',
    deliverable: 'PNG or JPG',
    maxBytes: 2_000_000,
    limits: [
      appDefault(
        'size',
        '1280x720, at most 2 MB, JPG, GIF or PNG (to be re-read on the official page)',
      ),
    ],
    notes: [
      `Official page: ${S.ytThumbnail}`,
      'YouTube shows the video length in the bottom-right corner.',
    ],
  },
  'instagram-reel': {
    platform: 'instagram',
    deliverable: MP4,
    maxBytes: 300_000_000,
    limits: [
      documented(
        'publishing API',
        '3 s to 15 min, 23 to 60 fps, H.264 or HEVC, AAC, 300 MB (API only)',
        S.igMedia,
      ),
      appDefault('length in the app', '90 s (app default)'),
    ],
    notes: [],
  },
  'instagram-post': {
    platform: 'instagram',
    deliverable: 'PNG',
    maxBytes: 8_000_000,
    limits: [
      documented(
        'publishing API',
        'JPEG only, 8 MB, ratio 4:5 to 1.91:1, width 320 to 1440 (API only)',
        S.igMedia,
      ),
    ],
    notes: [JPEG_ONLY],
  },
  'instagram-story': {
    platform: 'instagram',
    deliverable: 'PNG',
    limits: [appDefault('size', '1080x1920 (app default, not read on an official page)')],
    notes: [],
  },
  'instagram-carousel': {
    platform: 'instagram',
    deliverable: 'PNG per slide',
    maxBytes: 8_000_000,
    limits: [
      documented(
        'carousel',
        "up to 20 items, all cropped to the first item's ratio (API only)",
        S.igPublishing,
      ),
    ],
    notes: [JPEG_ONLY],
  },
  'linkedin-post': {
    platform: 'linkedin',
    deliverable: 'PNG',
    maxBytes: 5_000_000,
    limits: [
      documented('ads image', 'JPG, PNG or GIF, 5 MB, 1.91:1 recommended 1200x628', S.liImageAds),
      appDefault('organic post size', '1200x628 (ads size used: no official organic size)'),
    ],
    notes: [],
  },
  'linkedin-document': {
    platform: 'linkedin',
    deliverable: 'PDF',
    maxBytes: 100_000_000,
    limits: [
      documented('document', 'PDF, 100 MB, 300 pages, every page the same size', S.liDocument),
    ],
    notes: [],
  },
  'instagram-story-video': {
    platform: 'instagram',
    deliverable: MP4,
    limits: [appDefault('length', '60 s per story (app default, not read on an official page)')],
    notes: [],
  },
  'tiktok-video': {
    platform: 'tiktok',
    deliverable: MP4,
    limits: [
      appDefault('size and length', '1080x1920 (app default, not read on an official page)'),
    ],
    notes: [],
  },
  'video-ad': noRules('ads', MP4),
  'ad-square': noRules('ads', 'PNG'),
  'ad-landscape': noRules('ads', 'PNG'),
  'ad-vertical': noRules('ads', 'PNG'),
  'square-video': noRules('ads', MP4),
  poster: noRules('print', 'PNG or PDF'),
}
