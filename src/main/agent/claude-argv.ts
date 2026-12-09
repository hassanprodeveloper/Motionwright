import { MCP_SERVER_NAME } from './mcp-server'

export type ArgvInput = {
  /** Existing CLI session to continue. */
  sessionId?: string
  /** Id for a new session; used when `sessionId` is absent. */
  newSessionId: string
  mcpConfigPath: string
  systemPromptPath: string
}

/**
 * Arguments for one agent turn. Three independent barriers keep the agent inside the app tools (ADR 0011):
 * no built-in tools, deny-by-default permissions, and an explicit deny list. `--safe-mode` is not used
 * because it also drops our MCP server (verified on CLI 2.1.337); user settings, slash commands and
 * CLAUDE.md files are switched off instead (the env var is set in claude-cli.ts).
 */
export function buildArgv(input: ArgvInput): string[] {
  return [
    '-p',
    '--input-format',
    'stream-json',
    '--output-format',
    'stream-json',
    '--verbose',
    '--include-partial-messages',
    ...(input.sessionId ? ['--resume', input.sessionId] : ['--session-id', input.newSessionId]),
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
    `mcp__${MCP_SERVER_NAME}__*`,
    '--disallowedTools',
    'Bash,Edit,Write,NotebookEdit,WebFetch,WebSearch,Task,Read,Glob,Grep',
    '--append-system-prompt-file',
    input.systemPromptPath,
  ]
}
