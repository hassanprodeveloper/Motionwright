import { access, constants } from 'node:fs/promises'
import { delimiter, join } from 'node:path'

export type LocateInput = {
  platform: NodeJS.Platform
  home: string
  pathEnv: string
  appData?: string
  savedPath?: string
}

const exe = (platform: NodeJS.Platform): string[] =>
  platform === 'win32' ? ['claude.exe', 'claude.cmd'] : ['claude']

/** Ordered candidate paths. macOS apps launched from Finder do not inherit the shell PATH, so known folders are listed too. */
export function candidatePaths(input: LocateInput): string[] {
  const { platform, home, pathEnv, appData, savedPath } = input
  const dirs = [...pathEnv.split(delimiter).filter(Boolean)]
  if (platform === 'win32') {
    dirs.push(join(home, '.local', 'bin'), join(appData ?? join(home, 'AppData', 'Roaming'), 'npm'))
  } else {
    dirs.push(
      join(home, '.local', 'bin'),
      join(home, '.claude', 'local'),
      join(home, '.npm-global', 'bin'),
      '/opt/homebrew/bin',
      '/usr/local/bin',
    )
  }
  const found = dirs.flatMap((dir) => exe(platform).map((name) => join(dir, name)))
  return [...new Set([...(savedPath ? [savedPath] : []), ...found])]
}

export async function existingFiles(paths: string[]): Promise<string[]> {
  const checks = await Promise.all(
    paths.map((p) =>
      access(p, constants.F_OK).then(
        () => p,
        () => undefined,
      ),
    ),
  )
  return checks.filter((p): p is string => p !== undefined)
}
