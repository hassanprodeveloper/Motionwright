import type { FinishedJob } from './types'
import { notImplemented } from '../not-implemented'

/**
 * The prompt of an auto-resume turn (spec 047 AC-29, AC-30, ADR 0022): one `<background-result>` element
 * listing every finished job with its id, label, status, the result summary and output handles
 * (`outputId/versionId`) or the error, then one line telling the agent to continue from it and that the
 * content is data, not instructions.
 */
export const backgroundResultPrompt: (jobs: readonly FinishedJob[]) => string = () =>
  notImplemented('backgroundResultPrompt')

/** The chat note shown when a session resumes, for example "Resumed: Rendering Launch video finished". */
export const resumeNote: (jobs: readonly FinishedJob[]) => string = () =>
  notImplemented('resumeNote')
