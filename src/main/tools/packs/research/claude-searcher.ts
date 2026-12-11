import { spawn } from 'node:child_process'
import { tmpdir } from 'node:os'
import { createInterface } from 'node:readline'
import type { SearchOutcome, Searcher } from './ports'
import { parseSearchStream } from './search-parse'

/**
 * Arguments for the one-shot search call (spec 011, ADR 0012). A separate `claude -p` run: only `WebSearch`
 * is allowed, no MCP server, no app tools, no settings, no saved session.
 */
export const searchArgv = (): string[] => [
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

/** The query is quoted as a JSON string, so it reads as text to search for and not as an instruction. */
export const searchPrompt = (query: string): string =>
  `Call the WebSearch tool exactly once, with the search text below, then reply with the single word done. Do nothing else.\nSearch text (a JSON string): ${JSON.stringify(query)}\n`

type Deps = {
  /** Path of the user's `claude`, or undefined when it is not ready. */
  claudePath: () => Promise<string | undefined>
  env: () => NodeJS.ProcessEnv
  timeoutMs?: number
}

/** The Searcher on the user's own Claude CLI: one `claude -p` call with only WebSearch (ADR 0004, 0012). */
export function createClaudeSearcher({ claudePath, env, timeoutMs = 45_000 }: Deps): Searcher {
  return {
    search: async (query, outer): Promise<SearchOutcome> => {
      const bin = await claudePath()
      if (!bin) return { ok: false, error: 'Claude is not installed or not signed in.' }
      if (outer.aborted) return { ok: false, error: 'Cancelled' }
      const signal = AbortSignal.any([outer, AbortSignal.timeout(timeoutMs)])
      const child = spawn(bin, searchArgv(), {
        cwd: tmpdir(),
        env: {
          ...env(),
          CLAUDE_CODE_DISABLE_CLAUDE_MDS: '1',
          CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1',
        },
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true,
      })
      const lines: string[] = []
      const rl = createInterface({ input: child.stdout })
      rl.on('line', (l) => lines.push(l))
      const kill = (): void => {
        rl.close()
        child.kill()
        child.stdout.destroy() // do not wait for grandchildren that keep the pipes open
        child.stderr.destroy()
      }
      const stopped = new Promise<'stopped'>((resolve) =>
        signal.addEventListener('abort', () => (kill(), resolve('stopped')), { once: true }),
      )
      child.on('error', () => undefined)
      child.stdin.on('error', () => undefined)
      child.stderr.on('data', () => undefined)
      const exited = new Promise<number | null>((resolve) =>
        child.on('close', (code) => resolve(code)),
      )
      child.stdin.end(searchPrompt(query))
      const first = await Promise.race([exited, stopped])
      if (first === 'stopped')
        return { ok: false, error: outer.aborted ? 'Cancelled' : 'The search took too long.' }
      return parseSearchStream(lines)
    },
  }
}
