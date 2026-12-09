import { execFile } from 'node:child_process'
import { relative } from 'node:path'
import { z } from 'zod'
import type { Finding } from '@shared/checks'
import type { Target } from '../modules/health'
import type { DesignGuard } from './port'

/** Runs a program and gives back what it printed, whatever its exit code (lint exits 1 on errors). Rejects when it cannot run. */
export type LintExec = (
  file: string,
  args: string[],
  env: Record<string, string | undefined>,
) => Promise<string>

const Report = z.object({
  findings: z.array(
    z.object({
      code: z.string(),
      severity: z.string(),
      message: z.string(),
      fixHint: z.string().optional(),
      file: z.string().optional(),
      line: z.number().int().optional(),
    }),
  ),
})

export const lintArgs = (compositionDir: string): string[] => ['lint', compositionDir, '--json']

/**
 * The findings that matter from `hyperframes lint --json` (0.10.25, verified): errors and warnings, minus
 * `studio_*` notes about the Studio editor. The exit code is not trusted; the JSON is.
 */
export function parseLintOutput(stdout: string, compositionDir: string): Finding[] {
  const start = stdout.indexOf('{')
  const end = stdout.lastIndexOf('}')
  let report: z.infer<typeof Report> | undefined
  try {
    const parsed = Report.safeParse(JSON.parse(stdout.slice(start, end + 1)))
    report = parsed.success ? parsed.data : undefined
  } catch {
    report = undefined
  }
  if (!report) throw new Error('The Hyperframes lint gave an answer the app cannot read.')
  return report.findings.flatMap((f): Finding[] => {
    if (f.code.startsWith('studio_')) return []
    if (f.severity !== 'error' && f.severity !== 'warning') return []
    const file = f.file ? relative(compositionDir, f.file) : undefined
    return [
      {
        code: f.code,
        severity: f.severity,
        message: f.message,
        ...(f.fixHint ? { fixHint: f.fixHint } : {}),
        ...(file && !file.startsWith('..') ? { file } : {}),
        ...(f.line ? { line: f.line } : {}),
      },
    ]
  })
}

const lintEnv = (): Record<string, string | undefined> => ({
  ...process.env,
  ELECTRON_RUN_AS_NODE: '1',
  HYPERFRAMES_NO_TELEMETRY: '1',
  HF_CLI_TELEMETRY_DISABLED: '1',
  DO_NOT_TRACK: '1',
})

const defaultExec: LintExec = (file, args, env) =>
  new Promise((resolve, reject) => {
    execFile(file, args, { env, timeout: 30_000, windowsHide: true }, (error, stdout) => {
      const failedToRun = error && (('killed' in error && error.killed) || !stdout.trim())
      if (failedToRun) reject(new Error(`The Hyperframes lint did not run: ${error.message}`))
      else resolve(stdout)
    })
  })

type Deps = { target: () => Target; exec?: LintExec }

/** Structural check of a composition with Hyperframes' own linter, run on the app's Node like the renderer. */
export function createHyperframesLintGuard({ target, exec = defaultExec }: Deps): DesignGuard {
  return {
    name: 'hyperframes-lint',
    check: async ({ compositionDir, kind }) => {
      if (kind !== 'video') return [] // stills are plain pages, not Hyperframes compositions (spec 009)
      const t = target()
      const stdout = await exec(t.file, [...t.args, ...lintArgs(compositionDir)], lintEnv())
      return parseLintOutput(stdout, compositionDir)
    },
  }
}
