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

/** `mcp__<server>__<name>` for one tool. */
export const qualifiedToolName = (serverName: string, tool: string): string =>
  `mcp__${serverName}__${tool}`

/**
 * Arguments for one turn (spec 047 AC-1..AC-3): stream-json in and out with partial messages, no built-in
 * tools, deny-by-default permissions, no user settings or slash commands, only our MCP server, and an
 * `--allowedTools` list naming each allowed tool as `mcp__<server>__<name>` (never a wildcard).
 * `--safe-mode` is not used because it also drops our MCP server (verified on CLI 2.1.337); CLAUDE.md
 * files are switched off through the env (adapter.ts).
 */
export const buildArgv = (input: ArgvInput): string[] => [
  '-p',
  '--input-format',
  'stream-json',
  '--output-format',
  'stream-json',
  '--verbose',
  '--include-partial-messages',
  ...(input.resumeId ? ['--resume', input.resumeId] : ['--session-id', input.newSessionId]),
  '--tools',
  '',
  '--permission-mode',
  'dontAsk',
  '--setting-sources',
  '',
  '--disable-slash-commands',
  '--strict-mcp-config',
  '--mcp-config',
  input.mcpConfigPath,
  '--allowedTools',
  input.allowedTools.map((t) => qualifiedToolName(input.serverName, t)).join(','),
  '--disallowedTools',
  DENIED_BUILTIN_TOOLS.join(','),
  '--append-system-prompt-file',
  input.systemPromptPath,
]
