/**
 * Arguments for the one-shot search call (spec 011, ADR 0012). It is a separate `claude -p` run: only
 * `WebSearch` is allowed, no MCP server, no app tools, no settings, no saved session. The agent's own
 * session keeps every web tool denied (claude-argv.ts).
 */
export function searchArgv(): string[] {
  return [
    '-p',
    '--output-format',
    'stream-json',
    '--verbose',
    '--no-session-persistence',
    '--tools',
    'WebSearch',
    '--permission-mode',
    'dontAsk',
    '--allowedTools',
    'WebSearch',
    '--disallowedTools',
    'Bash,Edit,Write,NotebookEdit,WebFetch,Task,Read,Glob,Grep',
    '--setting-sources',
    '',
    '--disable-slash-commands',
    '--strict-mcp-config',
    '--mcp-config',
    JSON.stringify({ mcpServers: {} }),
  ]
}

/** The query is quoted as a JSON string, so it reads as text to search for and not as an instruction. */
export const searchPrompt = (query: string): string =>
  `Call the WebSearch tool exactly once, with the search text below, then reply with the single word done. Do nothing else.\nSearch text (a JSON string): ${JSON.stringify(query)}\n`
