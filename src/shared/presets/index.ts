import { ad } from './ad'
import { instagramCarousel } from './instagram-carousel'
import { instagramPost } from './instagram-post'
import { instagramReel } from './instagram-reel'
import { linkedinDocument } from './linkedin-document'
import { linkedinPost } from './linkedin-post'
import { poster } from './poster'
import { DESTINATION_IDS } from './schema'
import type { DestinationId, DestinationPreset } from './schema'
import { youtubeShort } from './youtube-short'
import { youtubeVideo } from './youtube-video'

/** Complete by construction: a missing destination is a type error. */
const BY_ID: Record<DestinationId, DestinationPreset> = {
  'youtube-video': youtubeVideo,
  'youtube-short': youtubeShort,
  'instagram-reel': instagramReel,
  ad,
  poster,
  'instagram-post': instagramPost,
  'linkedin-post': linkedinPost,
  'instagram-carousel': instagramCarousel,
  'linkedin-document': linkedinDocument,
}

export const PRESETS: readonly DestinationPreset[] = DESTINATION_IDS.map((id) => BY_ID[id])

export const presetOf = (id: DestinationId): DestinationPreset => BY_ID[id]
