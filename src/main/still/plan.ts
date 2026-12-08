import { existsSync } from 'node:fs'
import { join } from 'node:path'
import type { StillKind } from '@shared/still'

/** What an export will make, decided before any browser starts. */
export type StillPlan =
  { ok: true; sources: string[]; pages: number } | { ok: false; error: string }

const missing = (file: string): StillPlan => ({
  ok: false,
  error: `The composition has no ${file}. Write it with write_files first.`,
})

/** Checks the composition folder for the kind and lists the HTML files to capture, in order. */
export async function planStill(kind: StillKind, compositionDir: string): Promise<StillPlan> {
  const index = join(compositionDir, 'index.html')
  if (!existsSync(index)) return missing('index.html')
  return { ok: true, sources: [index], pages: 1 }
}
