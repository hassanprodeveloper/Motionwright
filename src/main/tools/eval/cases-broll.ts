import type { CaseRow } from './cases'

/** B-roll over the user's own talking-head recording (spec 061 S6). */
export const BROLL_CASES: readonly CaseRow[] = [
  ['add b-roll graphics to my talking head video', 'video_broll', 'video_transcribe'],
  ['put animated numbers over my recording while I talk', 'video_broll'],
  ['cut away to a chart when I mention the figures in my video', 'video_broll'],
  ['make my uploaded explainer video more engaging with motion graphics', 'video_broll'],
  ['transcribe my talking head video with word timings', 'video_transcribe'],
  ['what does the speaker say in my recording and when', 'video_transcribe'],
  ['get the words and times from the video I uploaded', 'video_transcribe'],
]
