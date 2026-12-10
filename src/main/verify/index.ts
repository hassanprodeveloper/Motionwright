/** Verify loop and shared creative infrastructure for W5 (spec 051). */
/** W1 calls `resetVerifyBudgets(sessionDir)` before every user-message turn (lead decision). */
export { resetVerifyBudgets, takeVerifyPass } from './budget'
export { verifyLogo, verifyStill, verifyVideo } from './run'
export type { VerifyRequest } from './run'
export { unwiredHost } from './host'
export type { CreativeHost, RunProcess } from './host'
