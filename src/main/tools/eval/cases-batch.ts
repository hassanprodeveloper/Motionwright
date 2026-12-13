import type { CaseRow } from './cases'

/** One template, many rows (pack `video`, spec 061 S4). */
export const BATCH_CASES: readonly CaseRow[] = [
  ['make 10 versions of this ad, one per product in my csv', 'video_batch'],
  ['render the text message video for each row of this spreadsheet', 'video_batch'],
  ['make a wrapped recap video for every customer in this table', 'video_batch'],
  ['generate ad variations of the video with a different headline each', 'video_batch'],
]
