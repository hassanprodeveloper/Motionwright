import type { UsageWindow } from '@shared/claude'
import type { Engine } from '../port'
import { notImplemented } from '../../harness/not-implemented'

/** Lowest Claude Code version the adapter is tested against (stream shapes, isolation flags). */
export const CLAUDE_CLI_MIN_VERSION = '2.1.339'

export type ClaudeCliDeps = {
  /** Path of the user's `claude`, or undefined when it is not installed or not ready. */
  claudePath: () => Promise<string | undefined>
  /**
   * Base environment for the child (Phase 1: the old `claude/probe.childEnv`, API-key variables removed).
   * The adapter adds `CLAUDE_CODE_DISABLE_CLAUDE_MDS=1`.
   */
  env: () => NodeJS.ProcessEnv
  /** Called whenever the CLI reports rate-limit windows during a turn. */
  onLimits?: (windows: UsageWindow[]) => void
  /** Folder for the per-turn temp files (mcp config, system prompt); defaults to the OS temp folder. */
  tmpRoot?: string
  /** Home folder to redact from error text; defaults to `os.homedir()`. */
  home?: string
  /** New CLI session ids; defaults to `randomUUID`. */
  newId?: () => string
}

/**
 * The Engine on top of the user's own `claude` CLI (ADR 0004, 0020; spec 047 AC-7..AC-10). Per turn it
 * writes `mcp.json` (from `turn.mcp`) and `system.md` (exactly `turn.systemPrompt`) to a temp folder, spawns
 * `claude` with `buildArgv` (`engineSessionId` → `resumeId`; else `newEngineSessionId ?? newId()` →
 * `newSessionId`) in `turn.workingDir`, writes `stdinMessage(turn)` and maps stdout through
 * `createStreamParser`. Ends with one `done` (engineSessionId, usage) or `error`; `cancelled` when the
 * signal aborts (kills the child and stops reading at once); `not-ready` when there is no binary; a crash
 * without a result is `failed` with the stderr tail redacted. Temp files are removed after every turn.
 */
export const createClaudeCliEngine: (deps: ClaudeCliDeps) => Engine = () =>
  notImplemented('createClaudeCliEngine')
