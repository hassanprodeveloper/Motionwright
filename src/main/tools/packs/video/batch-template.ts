import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ROW_SCRIPT, rowScript } from './batch-rows'
import type { Row } from './batch-rows'

const SKIP = new Set(['renders', 'batch', 'segments'])

/** The data-duration (seconds) of the root composition, or undefined. */
export function compositionSeconds(html: string): number | undefined {
  const n = Number(
    /data-composition-id[^>]*?data-duration="([\d.]+)"|data-duration="([\d.]+)"[^>]*?data-composition-id/
      .exec(html)
      ?.slice(1)
      .find(Boolean),
  )
  return Number.isFinite(n) && n > 0 ? n : undefined
}

/** `<work>/batch/<001>`: the folder one row renders from. */
export const rowDir = (workRoot: string, index: number): string =>
  join(workRoot, 'batch', String(index + 1).padStart(3, '0'))

const same = async (file: string, text: string): Promise<boolean> =>
  (await readFile(file, 'utf8').catch(() => undefined)) === text

/** The row's render of this stage when its folder still matches the template and the row; else undefined. */
export async function existingRender(
  workRoot: string,
  index: number,
  row: Row,
  stage: 'draft' | 'final',
): Promise<string | undefined> {
  const dir = rowDir(workRoot, index)
  const file = join(dir, 'renders', `${stage}.mp4`)
  const [data, html, template] = await Promise.all([
    same(join(dir, ROW_SCRIPT), rowScript(row)),
    readFile(join(dir, 'index.html'), 'utf8').catch(() => undefined),
    readFile(join(workRoot, 'index.html'), 'utf8').catch(() => ''),
  ])
  const present = await readFile(file).then(
    () => true,
    () => false,
  )
  return data && html === template && present ? file : undefined
}

/** Fresh copy of the template (without renders, batch and segments) plus the row's `row.js`. */
export async function prepareRow(workRoot: string, index: number, row: Row): Promise<string> {
  const dir = rowDir(workRoot, index)
  await rm(dir, { recursive: true, force: true })
  await mkdir(dir, { recursive: true })
  for (const e of await readdir(workRoot)) {
    if (!SKIP.has(e)) await cp(join(workRoot, e), join(dir, e), { recursive: true })
  }
  await writeFile(join(dir, ROW_SCRIPT), rowScript(row))
  return dir
}
