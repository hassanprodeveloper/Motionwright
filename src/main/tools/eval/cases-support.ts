import type { CaseRow } from './cases'

/** Research, studio (presets, platform metadata) and jobs requests. */
export const SUPPORT_CASES: readonly CaseRow[] = [
  ['search the web for trending topics in fitness', 'research_search_web'],
  ['look up the latest stats about electric cars', 'research_search_web'],
  ['find references for retro poster styles online', 'research_search_web'],
  ['google what our competitors are posting', 'research_search_web'],
  ['research facts for my explainer about sleep', 'research_search_web'],
  ['read this article and summarise it', 'research_fetch_page'],
  ['open this link and use the info', 'research_fetch_page'],
  ['fetch the page at https://example.com/about', 'research_fetch_page'],
  ['check my youtube title and description against the limits', 'studio_check_platform_metadata'],
  ['is my video title too long for youtube', 'studio_check_platform_metadata'],
  [
    'validate the chapters and timestamps for my video description',
    'studio_check_platform_metadata',
  ],
  ['write a youtube description and check it fits', 'studio_check_platform_metadata'],
  ['what size should an instagram reel be', 'studio_destination_presets'],
  ['show me the presets for social platforms', 'studio_destination_presets'],
  ['which formats can I make, list the destinations', 'studio_destination_presets'],
  ['use the youtube shorts preset', 'studio_destination_presets'],
  ['set this up for a 16:9 youtube video', 'studio_destination_presets'],
  ['switch the format to linkedin square', 'studio_destination_presets'],
  ['cancel the render', 'jobs_cancel'],
  ['never mind, kill that music job', 'jobs_cancel'],
  ['stop the voiceover job', 'jobs_cancel'],
  ['abort the export that is queued', 'jobs_cancel'],
]
