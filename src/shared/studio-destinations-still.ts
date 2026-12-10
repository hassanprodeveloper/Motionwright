import {
  DESTINATION_SOURCES as S,
  Destination,
  EVEN_SAFE,
  appDefault,
  documented,
} from './studio-destinations'

const evenSafe = appDefault(
  'safe area',
  '5% on every side (app default: no platform publishes one)',
)
const JPEG_ONLY =
  "Instagram's publishing API accepts JPEG only; the phone app also accepts PNG (unverified)."

/** Image, carousel and PDF destinations (spec 052). New entries stay `unverified` until read on an official page. */
export const STILL_DESTINATIONS: readonly Destination[] = [
  {
    id: 'youtube-thumbnail',
    label: 'YouTube thumbnail',
    platform: 'youtube',
    kind: 'image',
    canvas: { width: 1280, height: 720 },
    ratio: '16:9',
    deliverable: 'PNG or JPG',
    maxBytes: 2_000_000,
    safeArea: EVEN_SAFE,
    limits: [
      appDefault(
        'size',
        '1280x720, at most 2 MB, JPG, GIF or PNG (to be re-read on the YouTube thumbnail page)',
      ),
      appDefault(
        'time stamp',
        'keep the bottom-right corner clear: YouTube shows the length there',
      ),
      evenSafe,
    ],
    notes: [`Official page: ${S.ytThumbnail}`],
  },
  {
    id: 'instagram-post',
    label: 'Instagram post',
    platform: 'instagram',
    kind: 'image',
    canvas: { width: 1080, height: 1350 },
    ratio: '4:5',
    deliverable: 'PNG',
    maxBytes: 8_000_000,
    safeArea: EVEN_SAFE,
    limits: [
      documented(
        'publishing API',
        'JPEG only, 8 MB, ratio 4:5 to 1.91:1, width 320 to 1440 (API only)',
        S.igMedia,
      ),
      evenSafe,
    ],
    notes: [JPEG_ONLY],
  },
  {
    id: 'instagram-carousel',
    label: 'Instagram carousel',
    platform: 'instagram',
    kind: 'carousel',
    canvas: { width: 1080, height: 1350 },
    ratio: '4:5',
    deliverable: 'PNG per slide',
    maxCount: 10,
    maxBytes: 8_000_000,
    safeArea: EVEN_SAFE,
    limits: [
      documented(
        'carousel',
        "up to 20 items, all cropped to the first item's ratio (API only)",
        S.igPublishing,
      ),
      evenSafe,
    ],
    notes: [JPEG_ONLY],
  },
  {
    id: 'linkedin-post',
    label: 'LinkedIn post',
    platform: 'linkedin',
    kind: 'image',
    canvas: { width: 1200, height: 628 },
    ratio: '1.91:1',
    deliverable: 'PNG',
    maxBytes: 5_000_000,
    safeArea: EVEN_SAFE,
    limits: [
      documented('ads image', 'JPG, PNG or GIF, 5 MB, 1.91:1 recommended 1200x628', S.liImageAds),
      appDefault('organic post size', '1200x628 (ads size used: no official organic size)'),
      evenSafe,
    ],
    notes: [],
  },
  {
    id: 'linkedin-document',
    label: 'LinkedIn document (PDF)',
    platform: 'linkedin',
    kind: 'pdf',
    canvas: { width: 1080, height: 1350 },
    ratio: '4:5',
    deliverable: 'PDF',
    maxCount: 20,
    maxBytes: 100_000_000,
    safeArea: EVEN_SAFE,
    limits: [
      documented('document', 'PDF, 100 MB, 300 pages, every page the same size', S.liDocument),
      evenSafe,
    ],
    notes: [],
  },
  {
    id: 'ad-square',
    label: 'Image ad (square)',
    platform: 'ads',
    kind: 'image',
    canvas: { width: 1080, height: 1080 },
    ratio: '1:1',
    deliverable: 'PNG',
    safeArea: EVEN_SAFE,
    limits: [appDefault('size', '1080x1080 (app default: an ad has no one platform)'), evenSafe],
    notes: [],
  },
].map((d) => Destination.parse(d))
