import { randomUUID } from 'node:crypto'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import type { UsageWindow } from '@shared/claude'
import type { EngineCapabilities, EngineEvent } from '@shared/engine'
import type { Engine, EngineTurnInput } from '../port'
import { buildArgv } from './argv'
import { classifyFailure, redact } from './failure'
import { buildMcpConfig } from './mcp-config'
import { runClaudeChild } from './child'

/** Lowest Claude Code version the adapter is tested against (stream shapes, isolation flags). */
export const CLAUDE_CLI_MIN_VERSION = '2.1.339'

/** What the Claude CLI engine can do (spec 047 AC-9). */
export const CLAUDE_CLI_CAPABILITIES: EngineCapabilities = {
  id: 'claude-cli',
  label: 'Claude Code',
  resume: true,
  images: true,
  minVersion: CLAUDE_CLI_MIN_VERSION,
}

export type ClaudeCliDeps = {
  /** Path of the user's `claude`, or undefined when it is not installed or not ready. */
  claudePath: () => Promise<string | undefined>
  /**
   * Base environment for the child (Phase 1: the old `claude/probe.childEnv`, API-key variables removed).
   * The adapter adds `CLAUDE_CODE_DISABLE_CLAUDE_MDS=1` and `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1` (spec 055 AC-13).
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

const cancelled: EngineEvent = { type: 'error', message: 'Cancelled', code: 'cancelled' }

/**
 * The Engine on top of the user's own `claude` CLI (ADR 0004, 0020; spec 047 AC-7..AC-10). Per turn it
 * writes `mcp.json` (from `turn.mcp`) and `system.md` (exactly `turn.systemPrompt`) to a temp folder, spawns
 * `claude` with `buildArgv` (`engineSessionId` → `resumeId`; else `newEngineSessionId ?? newId()` →
 * `newSessionId`) in `turn.workingDir`, writes `stdinMessage(turn)` and maps stdout through
 * `createStreamParser`. Ends with one `done` (engineSessionId, usage) or `error`; `cancelled` when the
 * signal aborts (kills the child and stops reading at once); `not-ready` when there is no binary; a crash
 * without a result is `failed` with the stderr tail redacted. Temp files are removed after every turn.
 */
export const createClaudeCliEngine = (deps: ClaudeCliDeps): Engine => {
  const newId = deps.newId ?? randomUUID
  async function* runTurn(turn: EngineTurnInput): AsyncGenerator<EngineEvent> {
    if (turn.signal.aborted) return yield cancelled
    const bin = await deps.claudePath()
    if (!bin)
      return yield {
        type: 'error',
        message: 'Claude Code is not installed or not signed in. Open Setup to fix it.',
        code: 'not-ready',
      }
    const tmp = await mkdtemp(join(deps.tmpRoot ?? tmpdir(), 'mw-turn-'))
    try {
      const mcpConfigPath = join(tmp, 'mcp.json')
      const systemPromptPath = join(tmp, 'system.md')
      await writeFile(mcpConfigPath, JSON.stringify(buildMcpConfig(turn.mcp)))
      await writeFile(systemPromptPath, turn.systemPrompt)
      const newSessionId = turn.newEngineSessionId ?? newId()
      const argv = buildArgv({
        resumeId: turn.engineSessionId,
        newSessionId,
        mcpConfigPath,
        systemPromptPath,
        serverName: turn.mcp.serverName,
        allowedTools: turn.mcp.allowedTools,
      })
      const env = { ...deps.env(), CLAUDE_CODE_DISABLE_CLAUDE_MDS: '1', CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1' }
      const child = runClaudeChild({ bin, argv, env, turn })
      for await (const e of child.events) {
        if (e.type === 'limits') deps.onLimits?.(e.windows)
        else if (e.type !== 'result') yield e
      }
      const { result, stderr, code } = await child.finished()
      if (turn.signal.aborted) return yield cancelled
      if (result?.isError)
        return yield classifyFailure(redact(result.message, deps.home ?? homedir()))
      if (result)
        return yield {
          type: 'done',
          engineSessionId: result.sessionId ?? turn.engineSessionId ?? newSessionId,
          usage: result.usage,
        }
      const tail = redact(stderr.trim(), deps.home ?? homedir())
      yield {
        type: 'error',
        message: tail || `Claude exited with code ${String(code)} without an answer.`,
        code: 'failed',
      }
    } catch (err) {
      if (turn.signal.aborted) return yield cancelled
      yield { type: 'error', message: redact(String(err), deps.home ?? homedir()), code: 'failed' }
    } finally {
      await rm(tmp, { recursive: true, force: true })
    }
  }
  return {
    capabilities: CLAUDE_CLI_CAPABILITIES,
    runTurn,
  }
}
