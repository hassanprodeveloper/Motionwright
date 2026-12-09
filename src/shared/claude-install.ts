/** Minimum Claude CLI version Motionwright is verified against (same set Kine verified). */
export const MIN_CLAUDE_VERSION = '2.1.330'

const parts = (v: string): number[] => v.split('.').map((n) => Number.parseInt(n, 10) || 0)

export function isOutdated(version: string, minimum: string = MIN_CLAUDE_VERSION): boolean {
  const a = parts(version)
  const b = parts(minimum)
  for (let i = 0; i < 3; i++) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0)
    if (diff !== 0) return diff < 0
  }
  return false
}

export type Invocation = { file: string; args: string[] }

/** Anthropic's official installer (code.claude.com/docs/en/setup). User-level, no admin needed. */
export function installerInvocation(
  platform: string,
): (Invocation & { display: string }) | undefined {
  if (platform === 'darwin') {
    const display = 'curl -fsSL https://claude.ai/install.sh | bash'
    return { file: '/bin/bash', args: ['-c', display], display }
  }
  if (platform === 'win32') {
    const display = 'irm https://claude.ai/install.ps1 | iex'
    return {
      file: 'powershell.exe',
      args: ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', display],
      display,
    }
  }
  return undefined
}

/** Opens a terminal window so the user can paste a command (the fallback when in-app install fails). */
export function terminalInvocation(platform: string): Invocation | undefined {
  if (platform === 'darwin') return { file: 'open', args: ['-a', 'Terminal'] }
  if (platform === 'win32') return { file: 'cmd.exe', args: ['/c', 'start', 'powershell.exe'] }
  return undefined
}
