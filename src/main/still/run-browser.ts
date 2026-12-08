import { spawn } from 'node:child_process'
import { killTree } from '../render/kill-tree'

/** Runs the browser once. Resolves to undefined on success, or a message. Never throws. */
export type BrowserRun = (args: string[], signal: AbortSignal) => Promise<string | undefined>

/** A browser that has not finished by now is stuck. */
const TIMEOUT_MS = 60_000

/**
 * Runs one program as its own process group and waits for it. Abort and timeout end the whole tree
 * (browser helpers included). `onLine` sees each line of standard output (used by tests).
 */
export function runBrowser(
  file: string,
  args: string[],
  signal: AbortSignal,
  onLine?: (line: string) => void,
): Promise<string | undefined> {
  return new Promise((resolve) => {
    if (signal.aborted) return resolve('Cancelled')
    const child = spawn(file, args, {
      detached: process.platform !== 'win32',
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    })
    let log = ''
    let settled = false
    const finish = (result: string | undefined): void => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      signal.removeEventListener('abort', onAbort)
      resolve(result)
    }
    const onAbort = (): void => {
      killTree(child)
      setTimeout(() => finish('Cancelled'), 1500).unref() // grandchildren can hold the pipes open
    }
    const timer = setTimeout(() => {
      killTree(child)
      finish('The browser took too long and was stopped.')
    }, TIMEOUT_MS)
    const collect = (d: Buffer): void => {
      log = (log + d.toString()).slice(-4000)
      if (onLine) for (const line of d.toString().split('\n')) if (line.trim()) onLine(line.trim())
    }
    child.stdout.on('data', collect)
    child.stderr.on('data', collect)
    signal.addEventListener('abort', onAbort, { once: true })
    child.on('error', (e) => finish(`Could not start the browser: ${e.message}`))
    child.on('close', (code) => {
      if (signal.aborted) return finish('Cancelled')
      finish(
        code === 0 ? undefined : `The browser stopped with code ${code}: ${log.trim().slice(-600)}`,
      )
    })
  })
}
