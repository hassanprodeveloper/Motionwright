import { z } from 'zod'
import { ClaudeStatus, ClaudeUsage } from '../claude'
import { Settings } from '../settings'

/** App, Claude and settings channels, spread into the main contract. */
export const coreContract = {
  'app:getInfo': {
    input: z.void(),
    output: z.object({ name: z.string(), version: z.string(), platform: z.string() }),
  },
  'app:ping': {
    input: z.object({ message: z.string().min(1) }),
    output: z.object({ reply: z.string() }),
  },
  'claude:status': { input: z.void(), output: ClaudeStatus },
  'claude:recheck': { input: z.void(), output: ClaudeStatus },
  'claude:login': { input: z.void(), output: ClaudeStatus },
  'claude:install': { input: z.void(), output: ClaudeStatus },
  'claude:update': { input: z.void(), output: ClaudeStatus },
  'claude:usage': { input: z.void(), output: ClaudeUsage.nullable() },
  'claude:openTerminal': { input: z.void(), output: z.void() },
  'claude:installCommand': { input: z.void(), output: z.string().nullable() },
  'settings:get': { input: z.void(), output: Settings },
  /** Remembers that the first-run welcome was finished, so later launches open the app. */
  'settings:completeSetup': { input: z.void(), output: Settings },
} as const
