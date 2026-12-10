import { notImplemented } from '../../harness/not-implemented'

/** Built-in Claude Code tools denied by name as the second barrier (ADR 0011, 0020). */
export const DENIED_BUILTIN_TOOLS = [
  'Bash',
  'Edit',
  'Write',
  'NotebookEdit',
  'WebFetch',
  'WebSearch',
  'Task',
  'Read',
  'Glob',
  'Grep',
] as const

export type ArgvInput = {
  /** Existing CLI session to continue (`--resume`). */
  resumeId?: string
  /** Id for a new CLI session (`--session-id`); used only when `resumeId` is absent. */
  newSessionId: string
  mcpConfigPath: string
  systemPromptPath: string
  /** MCP server name, `motionwright`. */
  serverName: string
  /** Tool names without prefix that the engine may call this turn. */
  allowedTools: readonly string[]
}

/**
 * Arguments for one turn (spec 047 AC-1..AC-3): stream-json in and out with partial messages, no built-in
 * tools, deny-by-default permissions, no user settings or slash commands, only our MCP server, and an
 * `--allowedTools` list naming each allowed tool as `mcp__<server>__<name>` (never a wildcard).
 */
export const buildArgv: (input: ArgvInput) => string[] = () =>
  notImplemented('claude-cli buildArgv')

/** `mcp__<server>__<name>` for one tool. */
export const qualifiedToolName: (serverName: string, tool: string) => string = () =>
  notImplemented('claude-cli qualifiedToolName')
