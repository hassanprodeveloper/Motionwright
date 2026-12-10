/** Verify loop and shared creative infrastructure for W5 (spec 051). */
/** W1 calls `resetVerifyBudgets(sessionDir)` before every user-message turn (lead decision). */
export { resetVerifyBudgets, takeVerifyPass } from './budget'
export { verifyLogo, verifyStill, verifyVideo } from './run'
export type { VerifyRequest } from './run'
export { unwiredHost } from './host'
export type { CreativeHost, RunProcess } from './host'
/** The real process runner (kills the tree on abort); Phase 2 passes it to `create<Pack>Pack`. */
export { processHost } from './process'
