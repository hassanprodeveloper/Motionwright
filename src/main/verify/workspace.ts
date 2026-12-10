import { join } from 'node:path'
import { z } from 'zod'
import { notImplemented } from '../harness/not-implemented'

/**
 * The creative packs' working folders (spec 051): `<sessionDir>/work/<area>/<name>/`. Source files the agent
 * writes live here; rendered files are copied into outputs by the OutputStore. Nothing is written elsewhere.
 */
export const WorkArea = z.enum(['video', 'image', 'logo', 'brand'])
export type WorkArea = z.infer<typeof WorkArea>

/** Folder name the agent picks and reuses to edit, for example `launch-video`. */
export const WorkName = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lower-case words joined by hyphens, like launch-video.')
  .max(40)
export type WorkName = z.infer<typeof WorkName>

export const MAX_FILE_BYTES = 200_000
export const MAX_CALL_BYTES = 1_000_000
export const TEXT_EXTENSIONS = [
  '.html',
  '.css',
  '.js',
  '.mjs',
  '.json',
  '.svg',
  '.txt',
  '.md',
] as const

/** One whole file the agent sends; it replaces the file on disk. */
export const FileWrite = z.object({
  path: z
    .string()
    .min(1)
    .max(200)
    .describe('Relative to the work folder, for example index.html or css/main.css.'),
  content: z.string().max(MAX_FILE_BYTES),
})
export type FileWrite = z.infer<typeof FileWrite>

export type WriteResult = { ok: true; written: string[] } | { ok: false; error: string }

export const workDir = (sessionDir: string, area: WorkArea, name: WorkName): string =>
  join(sessionDir, 'work', area, name)

/**
 * Writes whole files into `root` and nowhere else. Validates every path first, so a refused call writes
 * nothing: no absolute paths, `..`, backslashes, NUL, links (file or parent) leading out, or other extensions.
 * Ports `src/main/agent/write-files.ts`.
 */
export async function writeWorkFiles(
  root: string,
  files: readonly FileWrite[],
  extensions: readonly string[] = TEXT_EXTENSIONS,
): Promise<WriteResult> {
  void root
  void files
  void extensions
  return notImplemented('writeWorkFiles')
}

/**
 * Copies a library element's file into `<root>/assets/<as>` (same path rules as writeWorkFiles) and returns
 * the relative path and pixel size, so the agent can place it with `<img src>` or CSS url().
 */
export async function placeElementFile(
  root: string,
  source: string,
  as: string,
): Promise<
  { ok: true; path: string; width?: number; height?: number } | { ok: false; error: string }
> {
  void root
  void source
  void as
  return notImplemented('placeElementFile')
}
