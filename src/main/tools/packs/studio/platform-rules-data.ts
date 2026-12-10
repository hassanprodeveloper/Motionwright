import type { TargetId } from './targets'
import { SOURCES as S, appDefault, documented } from './platform-rules'
import type { PlatformRules } from './platform-rules'

const MP4 = 'MP4 (H.264, AAC)'
const JPEG_ONLY =
  "Instagram's publishing API accepts JPEG only; the phone app also accepts PNG (unverified)."
const noRules = (platform: PlatformRules['platform'], deliverable: string): PlatformRules => ({
  platform,
  deliverable,
  limits: [],
  notes: ['No single platform page applies; size and length are app defaults.'],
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
    limits: [documented('length', 'up to 3 minutes, vertical', S.ytShort)],
    notes: [],
  },
  'youtube-thumbnail': {
    platform: 'youtube',
    deliverable: 'PNG or JPG',
    limits: [appDefault('format', 'JPG, GIF or PNG (to be re-read on the official page)')],
    notes: [
      `Official page: ${S.ytThumbnail}`,
      'YouTube shows the video length in the bottom-right corner.',
    ],
  },
  'instagram-reel': {
    platform: 'instagram',
    deliverable: MP4,
    limits: [
      documented(
        'publishing API',
        '3 s to 15 min, 23 to 60 fps, H.264 or HEVC, AAC (API only)',
        S.igMedia,
      ),
    ],
    notes: [],
  },
  'instagram-post': {
    platform: 'instagram',
    deliverable: 'PNG',
    limits: [documented('publishing API', 'JPEG only, ratio 4:5 to 1.91:1 (API only)', S.igMedia)],
    notes: [JPEG_ONLY],
  },
  'instagram-story': {
    platform: 'instagram',
    deliverable: 'PNG',
    limits: [appDefault('platform page', 'not read on an official page yet')],
    notes: [],
  },
  'instagram-carousel': {
    platform: 'instagram',
    deliverable: 'PNG per slide',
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
    limits: [
      documented('ads image', 'JPG, PNG or GIF, 1.91:1 horizontal recommended', S.liImageAds),
    ],
    notes: [],
  },
  'linkedin-document': {
    platform: 'linkedin',
    deliverable: 'PDF',
    limits: [
      documented('document', 'PDF, up to 300 pages, every page the same size', S.liDocument),
    ],
    notes: [],
  },
  'instagram-story-video': {
    platform: 'instagram',
    deliverable: MP4,
    limits: [appDefault('platform page', 'not read on an official page yet')],
    notes: [],
  },
  'tiktok-video': {
    platform: 'tiktok',
    deliverable: MP4,
    limits: [appDefault('platform page', 'not read on an official page yet')],
    notes: [],
  },
  'video-ad': noRules('ads', MP4),
  'ad-square': noRules('ads', 'PNG'),
  'ad-landscape': noRules('ads', 'PNG'),
  'ad-vertical': noRules('ads', 'PNG'),
  'square-video': noRules('ads', MP4),
  poster: noRules('print', 'PNG or PDF'),
}
