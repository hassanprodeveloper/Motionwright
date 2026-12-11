import { z } from 'zod'
import { ClaudeStatus, ClaudeUsage } from '../../claude'
import { EngineCapabilities } from '../../engine'

/**
 * Health of the active engine for Setup & Settings (spec 047). v1 has only `claude-cli`, so this is the
 * Claude CLI check (ADR 0004); a second engine turns it into a union keyed by engine id.
 */
export const EngineStatus = ClaudeStatus
export type EngineStatus = z.infer<typeof EngineStatus>

/** Latest rate-limit windows the engine reported in this app session; null before any turn ran. */
export const EngineUsage = ClaudeUsage
export type EngineUsage = z.infer<typeof EngineUsage>

/**
 * IPC channels of the `engine` domain (spec 047 AC-33). They replace the old `claude:*` channels one to one;
 * `engine:info` is new. Handlers: `src/main/ipc/harness/handlers/engine.ts` (composed by W4) over `EngineSetup`
 * (`src/main/engine/setup.ts`).
 */
export const engineContract = {
  /** The engine new turns use and what it can do. */
  'engine:info': { input: z.void(), output: z.object({ active: EngineCapabilities }) },
  'engine:status': { input: z.void(), output: EngineStatus },
  'engine:recheck': { input: z.void(), output: EngineStatus },
  /** Runs the engine's sign-in (browser), then re-checks. */
  'engine:login': { input: z.void(), output: EngineStatus },
  /** Runs the official installer (no admin), then re-checks. */
  'engine:install': { input: z.void(), output: EngineStatus },
  'engine:update': { input: z.void(), output: EngineStatus },
  'engine:usage': { input: z.void(), output: EngineUsage.nullable() },
  /** Opens a terminal for the guided fallback. */
  'engine:openTerminal': { input: z.void(), output: z.void() },
  /** The install command to show for copy-paste, or null on unsupported platforms. */
  'engine:installCommand': { input: z.void(), output: z.string().nullable() },
} as const

/** Push events of the `engine` domain, spread into `ipc/harness/events.ts`. */
export const engineEvents = {
  'engine:statusChanged': EngineStatus,
  'engine:usageChanged': EngineUsage,
} as const
