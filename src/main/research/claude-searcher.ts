import { spawn } from 'node:child_process'
import { tmpdir } from 'node:os'
import { createInterface } from 'node:readline'
import { childEnv } from '../claude/probe'
import type { SearchOutcome, Searcher } from './port'
import { searchArgv, searchPrompt } from './search-argv'
import { parseSearchStream } from './search-parse'

type Deps = {
  /** Path of the user's `claude`, or undefined when it is not ready. */
  claudePath: () => Promise<string | undefined>
  timeoutMs?: number
}

/** The Searcher on the user's own Claude CLI: one `claude -p` call with only WebSearch (ADR 0004, 0012). */
export function createClaudeSearcher({ claudePath, timeoutMs = 45_000 }: Deps): Searcher {
  return {
    search: async (query, outer): Promise<SearchOutcome> => {
      const bin = await claudePath()
      if (!bin) return { ok: false, error: 'Claude is not installed or not signed in.' }
      if (outer.aborted) return { ok: false, error: 'Cancelled' }
      const signal = AbortSignal.any([outer, AbortSignal.timeout(timeoutMs)])
      const child = spawn(bin, searchArgv(), {
        cwd: tmpdir(),
        env: { ...childEnv(), CLAUDE_CODE_DISABLE_CLAUDE_MDS: '1' },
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
        return {
          ok: false,
          error: outer.aborted ? 'Cancelled' : 'The search took too long.',
        }
      return parseSearchStream(lines)
    },
  }
}
