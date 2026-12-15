import { ALPHA_CASES } from './cases-alpha'
import { AUDIO_CASES } from './cases-audio'
import { APP_CASES } from './cases-app'
import { BATCH_CASES } from './cases-batch'
import { BRAND_CASES } from './cases-brand'
import { BROLL_CASES } from './cases-broll'
import { IMAGE_CASES } from './cases-image'
import { MOTION_CASES } from './cases-motion'
import { SOUNDTRACK_CASES } from './cases-soundtrack'
import { SUPPORT_CASES } from './cases-support'
import { VIDEO_CASES } from './cases-video'
import type { ExpectedTool } from './expected-tools'

/** One realistic creator request and the tool(s) `tools_find` must rank in its top 5 (any one counts). */
export type EvalCase = { request: string; expected: readonly [ExpectedTool, ...ExpectedTool[]] }

/** Compact form used by the case files: `[request, expected, ...alternatives]`. */
export type CaseRow = readonly [string, ExpectedTool, ...ExpectedTool[]]

export const toCases = (rows: readonly CaseRow[]): EvalCase[] =>
  rows.map(([request, ...expected]) => ({ request, expected: expected as EvalCase['expected'] }))

/** The golden set (ADR 0021 quality gate): at least 100 cases over every pack. */
export const EVAL_CASES: readonly EvalCase[] = [
  ...toCases(VIDEO_CASES),
  ...toCases(BROLL_CASES),

  ...toCases(ALPHA_CASES),
  ...toCases(MOTION_CASES),
  ...toCases(BATCH_CASES),
  ...toCases(IMAGE_CASES),
  ...toCases(BRAND_CASES),
  ...toCases(AUDIO_CASES),
  ...toCases(SOUNDTRACK_CASES),
  ...toCases(SUPPORT_CASES),
  ...toCases(APP_CASES),
]
