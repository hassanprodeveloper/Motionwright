import { redact } from './redact'

export type DiagnosticsContext = {
  appVersion: string
  electron: string
  node: string
  chrome: string
  os: string
  arch: string
  ramBytes: number
  freeDiskBytes: number
  modules: { id: string; version: string; state: string; error?: string }[]
  /** Claude readiness state only, for example "ready"; no paths or account data. */
  claudeState: string
  generationCount: number
  versionCount: number
  /** Most recent last. */
  errorLines: string[]
  home: string
  /** Typed text to blank out of error lines, such as generation titles. */
  privateStrings: string[]
}

const MAX_ERRORS = 20
const MAX_LINE = 300
const gb = (bytes: number) => `${(bytes / 1024 ** 3).toFixed(1)} GB`

/**
 * The text a user pastes into a bug report (architecture section 9). It holds versions, system
 * facts, module health, counts and the last error lines. It has no file contents, titles,
 * prompts or chat text because the context never carries them; error lines are redacted.
 */
export function collectDiagnostics(ctx: DiagnosticsContext): string {
  const opts = { home: ctx.home, privateStrings: ctx.privateStrings }
  const clean = (s: string) => redact(s, opts)
  const errors = ctx.errorLines.slice(-MAX_ERRORS).map((l) => clean(l).slice(0, MAX_LINE))
  const lines = [
    'Motionwright diagnostics',
    `App: ${ctx.appVersion}`,
    `Electron: ${ctx.electron} (Chromium ${ctx.chrome}, Node ${ctx.node})`,
    `System: ${ctx.os} ${ctx.arch}`,
    `Memory: ${gb(ctx.ramBytes)}, free disk: ${gb(ctx.freeDiskBytes)}`,
    `Claude: ${ctx.claudeState}`,
    `Generations: ${ctx.generationCount}, versions: ${ctx.versionCount}`,
    '',
    'Modules:',
    ...ctx.modules.map(
      (m) =>
        `- ${m.id} ${m.version}: ${m.state}${m.error ? ` (${clean(m.error).slice(0, 120)})` : ''}`,
    ),
    '',
    `Recent errors (last ${MAX_ERRORS}):`,
    ...(errors.length > 0 ? errors.map((e) => `- ${e}`) : ['- none']),
  ]
  return lines.join('\n')
}
