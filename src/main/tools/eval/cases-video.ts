import type { CaseRow } from './cases'

/** Motion-graphics video requests (pack `video`). */
export const VIDEO_CASES: readonly CaseRow[] = [
  ['make me a 30 second launch video for my app', 'video_write'],
  ['create an animated explainer video about our product', 'video_write'],
  ['I need a motion graphics intro for my youtube channel', 'video_write'],
  ['make a vertical video for tiktok announcing our sale', 'video_write'],
  ['animated promo clip for instagram reels', 'video_write'],
  ['make a short video ad with kinetic typography', 'video_write'],
  ['turn these stats into an animated video', 'video_write'],
  ['make an outro animation with subscribe button', 'video_write'],
  ['change the headline text in scene two of the video', 'video_write'],
  ['edit the composition so the logo animates in slower', 'video_write'],
  ['update the video colors to match my brand', 'video_write', 'brand_apply'],
  ['put my product photo into the video', 'video_write'],
  ['use the image I uploaded as the video background', 'video_write'],
  ['add my logo to the end card of the video', 'video_write'],
  ['show me a quick preview render of the video', 'video_render_draft'],
  ['render a draft so I can watch it', 'video_render_draft'],
  ['export the final video in full quality mp4', 'video_render_final'],
  ['render the final 1080p version', 'video_render_final'],
  ['check the video for text overflow and safe area problems', 'video_verify'],
  ['does the video timing look right, verify it', 'video_verify'],
  ['join the video parts into one long video', 'video_join'],
  ['put all the segments together with the voiceover', 'video_join'],
  ['merge the scenes into a single 10 minute video', 'video_join'],
]
