import { lstat, mkdir, realpath, writeFile } from 'node:fs/promises'
import { dirname, extname, isAbsolute, join, posix, relative, sep } from 'node:path'

/** Limits for one written file and one call (ported from `src/main/agent/write-files.ts`). */
export const MAX_FILE_BYTES = 200_000
export const MAX_CALL_BYTES = 1_000_000

type Result = { ok: true; written: string[] } | { ok: false; error: string }

/** Checks one path lexically. Returns the cleaned relative path or the reason it is refused. */
export function cleanPath(
  path: string,
  extensions: readonly string[],
): { path: string } | { error: string } {
  if (
    !path ||
    path.includes('\0') ||
    path.includes('\\') ||
    isAbsolute(path) ||
    /^[a-z]:/i.test(path)
  )
    return {
      error: `Path not allowed: ${JSON.stringify(path)}. Use a relative path like index.html.`,
    }
  const clean = posix.normalize(path)
  if (clean === '.' || clean === '..' || clean.startsWith('../'))
    return { error: `Path leaves the work folder: ${path}` }
  if (!extensions.includes(extname(clean).toLowerCase()))
    return { error: `File type not allowed: ${path}. Allowed: ${extensions.join(' ')}` }
  return { path: clean }
}

/** Real path of the deepest existing parent, so a symlinked folder cannot lead out. */
async function deepestRealParent(dir: string, root: string): Promise<string> {
  let current = dir
  for (;;) {
    try {
      return await realpath(current)
    } catch {
      if (current === root) return root
      current = dirname(current)
    }
  }
}

/** Refuses a cleaned path whose real parent is outside `root` or whose target is a link. */
export async function checkInside(root: string, path: string): Promise<string | undefined> {
  await mkdir(root, { recursive: true })
  const realRoot = await realpath(root)
  const target = join(root, path)
  const inside = relative(realRoot, await deepestRealParent(dirname(target), root))
  if (inside.startsWith('..') || isAbsolute(inside) || inside.split(sep)[0] === '..')
    return `Path leaves the work folder: ${path}`
  const existing = await lstat(target).catch(() => undefined)
  if (existing?.isSymbolicLink()) return `Refusing to write through a link: ${path}`
  return undefined
}

/**
 * Writes whole files into `root` and nowhere else. Validates every path first, so a refused call writes
 * nothing: no absolute paths, `..`, backslashes, NUL, links (file or parent) leading out, or other extensions.
 */
export async function writeFilesInside(
  root: string,
  files: readonly { path: string; content: string }[],
  extensions: readonly string[],
): Promise<Result> {
  const bytes = files.reduce((sum, f) => sum + Buffer.byteLength(f.content), 0)
  if (bytes > MAX_CALL_BYTES) return { ok: false, error: 'Too much content in one call; split it.' }
  const cleaned: { path: string; content: string }[] = []
  for (const f of files) {
    const c = cleanPath(f.path, extensions)
    if ('error' in c) return { ok: false, error: c.error }
    if (Buffer.byteLength(f.content) > MAX_FILE_BYTES)
      return { ok: false, error: `${f.path} is too large (limit ${MAX_FILE_BYTES} bytes).` }
    cleaned.push({ path: c.path, content: f.content })
  }
  for (const f of cleaned) {
    const refused = await checkInside(root, f.path)
    if (refused) return { ok: false, error: refused }
  }
  for (const f of cleaned) {
    const target = join(root, f.path)
    await mkdir(dirname(target), { recursive: true })
    await writeFile(target, f.content)
  }
  return { ok: true, written: cleaned.map((f) => f.path) }
}
