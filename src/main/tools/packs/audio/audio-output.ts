import { RESULT_SUMMARY_MAX } from '@shared/tools/manifest'
import { randomUUID } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import type { JobResult, JobRunContext } from '../../types'

/** A fresh scratch folder inside the session for files that are about to become an output version. */
export async function scratchDir(ctx: JobRunContext): Promise<string> {
  const dir = join(ctx.sessionDir, 'tmp', randomUUID())
  await mkdir(dir, { recursive: true })
  return dir
}

/** Creates the `audio` output (v1 = `files`) and the job result that points at it. */
export async function saveAudio(
  ctx: JobRunContext,
  r: { sessionId: string; title: string; files: string[]; summary: string },
): Promise<JobResult> {
  const out = await ctx.outputs.create({
    sessionId: r.sessionId,
    kind: 'audio',
    title: r.title,
    files: r.files,
  })
  return { summary: r.summary.slice(0, RESULT_SUMMARY_MAX), handles: [{ outputId: out.id, versionId: out.current }] }
}

export const seconds1 = (n: number): string => `${Number(n.toFixed(1))}`
