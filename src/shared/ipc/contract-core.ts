import { z } from 'zod'
import { ClaudeStatus, ClaudeUsage } from '../claude'

/** Claude channels, spread into the main contract. `app:getInfo` and `settings:get` live in harness `contract-app.ts`. */
export const coreContract = {
  'claude:status': { input: z.void(), output: ClaudeStatus },
  'claude:recheck': { input: z.void(), output: ClaudeStatus },
  'claude:login': { input: z.void(), output: ClaudeStatus },
  'claude:install': { input: z.void(), output: ClaudeStatus },
  'claude:update': { input: z.void(), output: ClaudeStatus },
  'claude:usage': { input: z.void(), output: ClaudeUsage.nullable() },
  'claude:openTerminal': { input: z.void(), output: z.void() },
  'claude:installCommand': { input: z.void(), output: z.string().nullable() },
} as const
