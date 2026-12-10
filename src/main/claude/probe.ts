import { execFile } from 'node:child_process'
import { pickEnv } from '../security/env-allowlist'

export type RunResult =
  | { ok: true; stdout: string }
  | { ok: false; reason: 'timeout' | 'spawn-failed' | 'exit'; detail: string }

/** `timeoutMs` overrides the default for one slow call. */
export type Run = (file: string, args: string[], timeoutMs?: number) => Promise<RunResult>

/** Names the CLI needs besides the common allowlist: its own config, proxies, certificates, XDG folders. */
const CLI_PREFIX =
  /^(CLAUDE_|ANTHROPIC_|XDG_|LC_)|^(https?_proxy|all_proxy|no_proxy|SSL_CERT_\w+|NODE_EXTRA_CA_CERTS|TERM)$/i

/**
 * Child environment (allowlist, security review L3): PATH, HOME and friends plus what the CLI itself reads.
 * The user's subscription login must be what runs, so API-key variables are dropped.
 */
export function childEnv(base: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
  const extra = Object.keys(base).filter((k) => CLI_PREFIX.test(k))
  const env: NodeJS.ProcessEnv = pickEnv(base, extra)
  delete env['ANTHROPIC_API_KEY']
  delete env['ANTHROPIC_AUTH_TOKEN']
  return env
}

/** Runs a program without a shell, with a timeout. Never throws. */
export function createRun(defaultTimeoutMs = 10_000, extraEnv: NodeJS.ProcessEnv = {}): Run {
  return (file, args, timeoutMs) =>
    new Promise((resolve) => {
      execFile(
        file,
        args,
        {
          timeout: timeoutMs ?? defaultTimeoutMs,
          env: { ...childEnv(), ...extraEnv },
          windowsHide: true,
        },
        (error, stdout) => {
          if (!error) return resolve({ ok: true, stdout })
          if ('killed' in error && error.killed)
            return resolve({ ok: false, reason: 'timeout', detail: 'did not answer in time' })
          const code = (error as NodeJS.ErrnoException).code
          if (typeof code === 'string')
            return resolve({ ok: false, reason: 'spawn-failed', detail: code })
          resolve({ ok: false, reason: 'exit', detail: `exited with code ${String(code)}` })
        },
      )
    })
}
