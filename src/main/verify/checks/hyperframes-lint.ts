import { relative } from 'node:path'
import { z } from 'zod'
import { pickEnv } from '../../security/env-allowlist'
import type { VerifyFinding } from '@shared/verify'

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

/**
 * `hyperframes lint <dir> --json` (0.10.25), kept from `src/main/guard/hyperframes-lint.ts` (lead decision).
 * Run on the app's Node with ELECTRON_RUN_AS_NODE and telemetry off; the exit code is not trusted, the JSON is.
 */
export const lintArgs = (compositionDir: string): string[] => ['lint', compositionDir, '--json']

function readReport(stdout: string): z.infer<typeof Report> {
  const start = stdout.indexOf('{')
  const end = stdout.lastIndexOf('}')
  try {
    const parsed = Report.safeParse(JSON.parse(stdout.slice(start, end + 1)))
    if (parsed.success) return parsed.data
  } catch {
    // falls through to the readable error
  }
  throw new Error('The HyperFrames lint gave an answer the app cannot read.')
}

/**
 * Errors and warnings as code `hyperframes` (message prefixed with the linter's code, fix = its fixHint,
 * where = file relative to the composition + line); `studio_*` and info findings dropped. Unreadable
 * output throws "The HyperFrames lint gave an answer the app cannot read."
 */
export function parseLintOutput(stdout: string, compositionDir: string): VerifyFinding[] {
  return readReport(stdout).findings.flatMap((f): VerifyFinding[] => {
    if (f.code.startsWith('studio_')) return []
    if (f.severity !== 'error' && f.severity !== 'warning') return []
    const file = f.file ? relative(compositionDir, f.file) : undefined
    const where =
      file && !file.startsWith('..') ? `${file}${f.line ? `:${f.line}` : ''}` : undefined
    return [
      {
        code: 'hyperframes',
        severity: f.severity,
        message: `${f.code}: ${f.message}`.slice(0, 300),
        ...(f.fixHint ? { fix: f.fixHint.slice(0, 300) } : {}),
        ...(where ? { where: where.slice(0, 120) } : {}),
      },
    ]
  })
}

/** Environment for running the HyperFrames CLI on the app's own Node, telemetry off. */
export const hyperframesEnv = (
  extra: Record<string, string | undefined> = {},
): Record<string, string | undefined> => ({
  ...pickEnv(),
  ELECTRON_RUN_AS_NODE: '1',
  HYPERFRAMES_NO_TELEMETRY: '1',
  HF_CLI_TELEMETRY_DISABLED: '1',
  DO_NOT_TRACK: '1',
  ...extra,
})
