import { spawn } from 'node:child_process'
import type { ChildProcess } from 'node:child_process'

/** Spawn options that let `killTree` stop the child and everything it started. */
export const treeSpawnOptions = {
  detached: process.platform !== 'win32',
  windowsHide: true,
} as const

/** Stops a child and its descendants: its own process group on macOS and Linux, `taskkill /T` on Windows. */
export function killTree(child: ChildProcess): void {
  const pid = child.pid
  if (pid === undefined) return
  if (process.platform === 'win32') {
    spawn('taskkill', ['/pid', String(pid), '/T', '/F'], { windowsHide: true }).on('error', () =>
      child.kill(),
    )
    return
  }
  try {
    process.kill(-pid, 'SIGKILL')
  } catch {
    child.kill('SIGKILL')
  }
}
