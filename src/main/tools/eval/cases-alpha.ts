import type { CaseRow } from './cases'

/** Transparent video output (video_render_final with alpha). */
export const ALPHA_CASES: readonly CaseRow[] = [
  ['export my lower third as a transparent webm with alpha', 'video_render_final'],
  [
    'render the overlay with a transparent background so I can drop it on my footage',
    'video_render_final',
  ],
  ['give me a prores 4444 mov with alpha for premiere', 'video_render_final'],
]
