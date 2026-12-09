import { join, sep } from 'node:path'

/**
 * Where a bundled package really lives. In a packaged app `app.getAppPath()` ends in `app.asar`,
 * but a child process started with `ELECTRON_RUN_AS_NODE` is given a file path, so it must point at
 * the unpacked copy (`app.asar.unpacked`, see `asarUnpack` in electron-builder.yml). Whether such a
 * child can read inside the archive is unverified, so we never rely on it.
 * In development the app path is a plain folder and nothing changes.
 */
export function resolveBundledPath(appPath: string, ...parts: string[]): string {
  const base = appPath.endsWith('.asar') ? `${appPath}.unpacked` : appPath
  return join(base, ...parts)
}

/** True when the path is inside an asar archive. */
export function insideAsar(path: string): boolean {
  return path.split(sep).some((part) => part.endsWith('.asar'))
}
