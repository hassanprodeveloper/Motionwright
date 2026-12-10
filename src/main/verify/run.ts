/**
 * Verify orchestration (spec 051 AC-37): only the output's current version, sources from
 * `OutputVersion.source`; a pass is taken only after the output, version and modules check out.
 */
export type { VerifyRequest } from './run-common'
export { verifyStill } from './run-still'
export { verifyLogo, verifyVideo } from './run-media'
