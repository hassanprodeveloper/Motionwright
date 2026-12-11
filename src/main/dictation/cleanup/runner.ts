import { spawn } from 'node:child_process'

export type CleanupRunInput = {
  bin: string
  argv: string[]
  cwd: string
  env: NodeJS.ProcessEnv
  /** Written to the child's stdin: the prompt never goes on the command line. */
  stdin: string
  /** Aborting kills the child. */
  signal: AbortSignal
}

export type CleanupRunOutcome = { ok: true; stdout: string } | { ok: false; error: string }

/** Runs `claude` once and collects its output; the port the cleanup service uses (tests pass a fake). */
export type CleanupRunner = (input: CleanupRunInput) => Promise<CleanupRunOutcome>

/** Arguments of the one-shot cleanup call: print mode, no tools, no MCP, no settings, no saved session. */
export const cleanupArgv = (model: string): string[] => [
  '-p',
  '--model',
  model,
  '--output-format',
  'text',
  '--no-session-persistence',
  '--tools',
  '',
  '--permission-mode',
  'dontAsk',
  '--setting-sources',
  '',
  '--disable-slash-commands',
  '--strict-mcp-config',
  '--mcp-config',
  JSON.stringify({ mcpServers: {} }),
]

export const spawnCleanupRunner: CleanupRunner = ({ bin, argv, cwd, env, stdin, signal }) =>
  new Promise((resolve) => {
    if (signal.aborted) return resolve({ ok: false, error: 'Stopped' })
    const child = spawn(bin, argv, { cwd, env, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true })
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (d: Buffer) => (stdout += d.toString()))
    child.stderr.on('data', (d: Buffer) => (stderr = (stderr + d.toString()).slice(-2000)))
    child.stdin.on('error', () => undefined)
    const stop = (): void => {
      child.kill()
      resolve({ ok: false, error: 'Stopped' })
    }
    signal.addEventListener('abort', stop, { once: true })
    child.on('error', (e) => resolve({ ok: false, error: e.message }))
    child.on('close', (code) => {
      signal.removeEventListener('abort', stop)
      resolve(
        code === 0
          ? { ok: true, stdout }
          : { ok: false, error: stderr.trim() || `claude exited with code ${String(code)}` },
      )
    })
    child.stdin.end(stdin)
  })
