import { spawn } from 'node:child_process'

type Killable = { pid?: number; kill: () => boolean }

type Deps = {
  platform?: string
  killGroup?: (pid: number) => void
  taskkill?: (pid: number) => void
}

/**
 * Stops a program and everything it started (browser workers, ffmpeg). On macOS/Linux the process leads its
 * own group (`detached`), so the whole group is killed; on Windows `taskkill /T /F` ends the tree.
 * Ported from `src/main/render/kill-tree.ts`.
 */
export function killTree(child: Killable, deps: Deps = {}): void {
  const {
    platform = process.platform,
    killGroup = (pid) => process.kill(-pid, 'SIGKILL'),
    taskkill = (pid) =>
      void spawn('taskkill', ['/pid', String(pid), '/T', '/F'], {
        windowsHide: true,
        stdio: 'ignore',
      }),
  } = deps
  try {
    if (child.pid === undefined) child.kill()
    else if (platform === 'win32') taskkill(child.pid)
    else killGroup(child.pid)
  } catch {
    child.kill() // the group is already gone or not ours: fall back to the process itself
  }
}
