/** Variables a child program may inherit; everything else (tokens, cloud keys) stays in the app. */
const ALLOWED = [
  'PATH',
  'HOME',
  'USER',
  'LOGNAME',
  'TMPDIR',
  'TEMP',
  'TMP',
  'LANG',
  'LC_ALL',
  'SHELL',
  // Windows needs these to start any program.
  'SystemRoot',
  'USERPROFILE',
  'APPDATA',
  'LOCALAPPDATA',
  'PATHEXT',
  'COMSPEC',
]

/** Copy only the allowlisted names (plus `extraNames`) from `base`; undefined values are dropped. */
export function pickEnv(
  base: Record<string, string | undefined> = process.env,
  extraNames: readonly string[] = [],
): Record<string, string> {
  const out: Record<string, string> = {}
  for (const name of [...ALLOWED, ...extraNames]) {
    const v = base[name]
    if (v !== undefined) out[name] = v
  }
  return out
}
