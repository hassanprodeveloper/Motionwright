import type { VideoTarget, VideoTargetId } from './design-targets'
import { EVEN_INSETS, VERTICAL_INSETS } from './design-targets-still'

/** A video joined from segments may last 30 minutes unless a target says less. */
export const DEFAULT_MAX_JOINED_SECONDS = 1800

/** Video targets of the registry (`design-targets.ts`). Lengths are what the app builds at most. */
const video = (
  id: VideoTargetId,
  label: string,
  width: number,
  height: number,
  maxSeconds: number,
  more: Partial<VideoTarget> = {},
): VideoTarget => ({
  id,
  media: 'video',
  label,
  canvas: { width, height },
  safe: height > width ? VERTICAL_INSETS : EVEN_INSETS,
  keepOut: [],
  verified: false,
  fps: 30,
  maxSeconds,
  maxJoinedSeconds: DEFAULT_MAX_JOINED_SECONDS,
  ...more,
})

export const VIDEO_TARGETS: Record<VideoTargetId, VideoTarget> = {
  'youtube-video': video('youtube-video', 'YouTube video', 1920, 1080, 180, { verified: true }),
  'youtube-short': video('youtube-short', 'YouTube Short', 1080, 1920, 180, { verified: true }),
  'instagram-reel': video('instagram-reel', 'Instagram Reel', 1080, 1920, 90, {
    maxBytes: 300_000_000,
  }),
  'instagram-story-video': video(
    'instagram-story-video',
    'Instagram story (video)',
    1080,
    1920,
    60,
  ),
  'tiktok-video': video('tiktok-video', 'TikTok video', 1080, 1920, 180),
  'video-ad': video('video-ad', 'Video ad (landscape)', 1920, 1080, 60),
  'square-video': video('square-video', 'Square video', 1080, 1080, 120),
}
