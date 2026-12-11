import { chmod, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createClaudeCliEngine } from './adapter'
import type { ClaudeCliDeps } from './adapter'
import type { Engine } from '../port'

/** Test-only fake `claude` scripts for the adapter tests (spec 047). */
export const ASSISTANT = `echo '{"type":"assistant","message":{"id":"m1","content":[{"type":"text","text":"Hello"}]}}'`
export const LIMITS = `echo '{"type":"rate_limit_event","rate_limit_info":{"unifiedWindows":{"seven_day":{"utilization":0.2,"resetsAt":9}}}}'`
export const RESULT_OK = `echo '{"type":"result","is_error":false,"result":"Hello","session_id":"sess-9","usage":{"input_tokens":7,"output_tokens":2}}'`
/** Records argv (one per line), cwd, stdin and env into $LOG and copies the mcp config and system prompt. */
export const RECORD = `for a in "$@"; do echo "$a" >> "$LOG/argv.txt"; done
while [ $# -gt 0 ]; do case "$1" in --mcp-config) cp "$2" "$LOG/mcp.json"; echo "$2" > "$LOG/mcp-path.txt";; --append-system-prompt-file) cp "$2" "$LOG/system.md";; esac; shift; done
pwd > "$LOG/pwd.txt"; cat > "$LOG/stdin.txt"; env > "$LOG/env.txt"`

export type ClaudeRig = {
  dir: string
  fakeClaude: (name: string, body: string) => Promise<string>
  engineFor: (bin: string | undefined, more?: Partial<ClaudeCliDeps>) => Engine
}

export async function createClaudeRig(): Promise<ClaudeRig> {
  const dir = await mkdtemp(join(tmpdir(), 'mw-claude-'))
  return {
    dir,
    fakeClaude: async (name, body) => {
      const file = join(dir, name)
      await writeFile(file, `#!/bin/sh\nLOG="${dir}"\n${body}\n`)
      await chmod(file, 0o755)
      return file
    },
    engineFor: (bin, more = {}) =>
      createClaudeCliEngine({
        claudePath: async () => bin,
        env: () => ({ PATH: process.env['PATH'], KEEP_ME: '1' }),
        home: dir,
        ...more,
      }),
  }
}
