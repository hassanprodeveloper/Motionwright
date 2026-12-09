import { execFile } from 'node:child_process'

export type RunResult =
  | { ok: true; stdout: string }
  | { ok: false; reason: 'timeout' | 'spawn-failed' | 'exit'; detail: string }

/** `timeoutMs` overrides the default for one slow call. */
export type Run = (file: string, args: string[], timeoutMs?: number) => Promise<RunResult>

/** Child environment: the user's subscription login must be what runs, so API-key vars are dropped. */
export function childEnv(base: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
  const env = { ...base }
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
