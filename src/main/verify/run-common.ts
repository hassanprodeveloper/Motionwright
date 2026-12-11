import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import type { Output, OutputVersion } from '@shared/outputs'
import type { ToolOutcome } from '@shared/tools/manifest'
import type { VerifyFinding } from '@shared/verify'
import type { ToolContext } from '../tools/types'
import { takeVerifyPass } from './budget'
import { contactSheetPath } from './contact-sheet'
import { reportOutcome, budgetUsedOutcome } from './report'
import type { SourceFile } from './styles'

/**
 * What every verify tool passes in. Only the output's current version is verified (its sources in the work
 * folder match it); a `versionId` other than current → error "only the current version can be verified".
 * Sources come from the version's `source` (kernel v2), relative to the session folder; none → error
 * "render it again".
 */
export type VerifyRequest = { ctx: ToolContext; outputId: string; versionId?: string }

export type Prepared = { output: Output; version: OutputVersion; sources: string[] }

const fail = (error: string, fix: string): { ok: false; outcome: ToolOutcome } => ({
  ok: false,
  outcome: { status: 'error', error, fix },
})

/** Finds the output, its current version and the absolute source paths; errors cost no pass. */
export async function prepare(
  req: VerifyRequest,
): Promise<{ ok: true; p: Prepared } | { ok: false; outcome: ToolOutcome }> {
  const { ctx } = req
  const output = await ctx.outputs.get(ctx.session.id, req.outputId)
  if (!output)
    return fail(
      `There is no output ${req.outputId} in this session.`,
      'Pass the outputId from the render or export result.',
    )
  if (req.versionId && req.versionId !== output.current) {
    return fail(
      `Only the current version can be verified; ${req.versionId} is not current (${output.current} is).`,
      'Leave versionId out to verify the current version.',
    )
  }
  const version = output.versions.find((v) => v.id === output.current)
  if (!version?.source?.length) {
    return fail(
      `"${output.title}" ${output.current} does not record its source files.`,
      'Render or export it again from its work folder, then verify the new version.',
    )
  }
  return {
    ok: true,
    p: { output, version, sources: version.source.map((s) => join(ctx.sessionDir, s)) },
  }
}

/** Takes a pass, runs the checks and the sheet, and turns them into the agent's outcome. */
export async function runPass(
  req: VerifyRequest,
  p: Prepared,
  work: (sheet: string) => Promise<{ findings: VerifyFinding[]; contactSheet?: string }>,
): Promise<ToolOutcome> {
  const taken = await takeVerifyPass(req.ctx.sessionDir, p.output.id)
  if (!taken.ok) return budgetUsedOutcome(taken.used)
  try {
    const sheet = contactSheetPath(req.ctx.sessionDir, p.output.id, p.version.id)
    const { findings, contactSheet } = await work(sheet)
    return reportOutcome({
      outputId: p.output.id,
      versionId: p.version.id,
      pass: taken.pass,
      passesLeft: taken.passesLeft,
      findings,
      errors: findings.filter((f) => f.severity === 'error').length,
      warnings: findings.filter((f) => f.severity === 'warning').length,
      ...(contactSheet ? { contactSheet } : {}),
    })
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e)
    return {
      status: 'error',
      error: `Verify could not finish: ${error}`.slice(0, 2000),
      fix: 'Fix the problem named above, render or export again, then verify.',
    }
  }
}

/** The work folder of a source path (`work/<area>/<name>/…`, relative to the session) as an absolute path. */
export const workRootOf = (sessionDir: string, source: string): string =>
  join(sessionDir, ...source.split('/').slice(0, 3))

/** Text sources for the brand check: the version's sources plus every .css file in the work folder. */
export async function brandSources(
  sources: readonly string[],
  workRoot: string,
): Promise<SourceFile[]> {
  const entries = await readdir(workRoot, { recursive: true, withFileTypes: true }).catch(() => [])
  const css = entries
    .filter((e) => e.isFile() && e.name.endsWith('.css'))
    .map((e) => join(e.parentPath, e.name))
  const files = [...new Set([...sources, ...css])]
  const read = await Promise.all(
    files.map(async (file) => ({ file, text: await readFile(file, 'utf8').catch(() => '') })),
  )
  return read.filter((s) => s.text)
}

/** The output's files of the current version as absolute paths, filtered by extension. */
export const versionFiles = (ctx: ToolContext, p: Prepared, ext: RegExp): string[] =>
  p.version.files
    .filter((f) => ext.test(f))
    .map((f) => ctx.outputs.absolutePath(ctx.session.id, p.output.id, f))
