import { spawn } from 'node:child_process'
import { basename } from 'node:path'
import { createInterface } from 'node:readline'
import type { CreativeHost, ProcessResult, RunProcess } from './host'
import { killTree } from './kill-tree'

const STDOUT_MAX = 8_000_000
const STDERR_MAX = 20_000
/** Grandchildren can keep the pipes open after a kill; settle anyway after this long. */
const ABORT_GRACE_MS = 1500

/**
 * The real process runner: spawns the program in its own process group, streams stdout lines to `onLine`,
 * keeps stdout (8 MB) and the stderr tail, and kills the whole tree when the signal aborts (rejects
 * "Cancelled"). A program that cannot start rejects with a plain message.
 */
export const runProcess: RunProcess = (cmd, opts) =>
  new Promise<ProcessResult>((resolve, reject) => {
    if (opts.signal.aborted) return reject(new Error('Cancelled'))
    const child = spawn(cmd.file, cmd.args, {
      env: cmd.env ?? process.env,
      detached: process.platform !== 'win32',
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    })
    let stdout = ''
    let stderr = ''
    let settled = false
    const settle = (fn: () => void): void => {
      if (settled) return
      settled = true
      opts.signal.removeEventListener('abort', onAbort)
      fn()
    }
    createInterface({ input: child.stdout }).on('line', (line) => {
      if (stdout.length < STDOUT_MAX) stdout += `${line}\n`
      opts.onLine?.(line)
    })
    child.stderr.on('data', (d: Buffer) => (stderr = (stderr + d.toString()).slice(-STDERR_MAX)))
    child.on('error', (e) =>
      settle(() => reject(new Error(`Could not start ${basename(cmd.file)}: ${e.message}`))),
    )
    child.on('close', (code) =>
      settle(() =>
        opts.signal.aborted ? reject(new Error('Cancelled')) : resolve({ code, stdout, stderr }),
      ),
    )
    function onAbort(): void {
      killTree(child)
      setTimeout(() => settle(() => reject(new Error('Cancelled'))), ABORT_GRACE_MS).unref()
    }
    opts.signal.addEventListener('abort', onAbort, { once: true })
  })

/** The host Phase 2 passes to `create<Pack>Pack(host)`. */
export const processHost: CreativeHost = { run: runProcess, now: () => new Date() }
