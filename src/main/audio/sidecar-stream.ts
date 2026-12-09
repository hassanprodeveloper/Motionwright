import { spawn } from 'node:child_process'
import { constants, setPriority } from 'node:os'

/**
 * Runs a program that answers with one JSON line at a time (spec 047). `onLine` sees each line as it arrives.
 * There is no total time limit: the program is stopped only after `idleMs` without a line, or on abort.
 * It runs below normal priority so the app stays responsive. Never throws; `error` is one plain line.
 */
export type ExecStream = (
  file: string,
  args: string[],
  input: string,
  o: { idleMs: number; signal?: AbortSignal | undefined; onLine: (line: string) => void },
) => Promise<{ ok: true } | { ok: false; error: string }>

export const execStream: ExecStream = (file, args, input, { idleMs, signal, onLine }) =>
  new Promise((resolve) => {
    const child = spawn(file, args, {
      windowsHide: true,
      env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
    })
    try {
      if (child.pid) setPriority(child.pid, constants.priority.PRIORITY_BELOW_NORMAL)
    } catch {
      // not permitted on this system: run at normal priority
    }
    let stderr = ''
    let buffer = ''
    let reason = ''
    let timer: NodeJS.Timeout | undefined
    const stop = (why: string): void => {
      reason = why
      child.kill()
    }
    const arm = (): void => {
      clearTimeout(timer)
      timer = setTimeout(() => stop('It stopped answering.'), idleMs)
    }
    const onAbort = (): void => stop('Stopped.')
    signal?.addEventListener('abort', onAbort, { once: true })
    if (signal?.aborted) onAbort()
    arm()
    child.stdout.on('data', (d: Buffer) => {
      arm()
      buffer += d.toString('utf8')
      let at = buffer.indexOf('\n')
      while (at >= 0) {
        const line = buffer.slice(0, at).trim()
        buffer = buffer.slice(at + 1)
        if (line) onLine(line)
        at = buffer.indexOf('\n')
      }
    })
    child.stderr.on('data', (d: Buffer) => (stderr += d.toString('utf8')))
    const end = (result: { ok: true } | { ok: false; error: string }): void => {
      clearTimeout(timer)
      signal?.removeEventListener('abort', onAbort)
      resolve(result)
    }
    child.on('error', (e) => end({ ok: false, error: e.message }))
    child.on('close', (code) => {
      const line = stderr.trim().split('\n').at(-1) ?? ''
      end(
        code === 0 && !reason
          ? { ok: true }
          : { ok: false, error: reason || line || `exited with code ${String(code)}` },
      )
    })
    child.stdin.end(input)
  })
