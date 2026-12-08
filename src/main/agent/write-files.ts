import { lstat, mkdir, realpath, writeFile } from 'node:fs/promises'
import { dirname, extname, isAbsolute, join, posix, relative, sep } from 'node:path'

export const MAX_FILE_BYTES = 200_000
export const MAX_CALL_BYTES = 1_000_000
const EXTENSIONS = new Set(['.html', '.css', '.js', '.mjs', '.json', '.svg', '.txt', '.md'])

type Result = { ok: true; written: string[] } | { ok: false; error: string }

/** Checks one path lexically. Returns the cleaned relative path or the reason it is refused. */
function cleanPath(path: string): { path: string } | { error: string } {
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
    return { error: `Path leaves the composition folder: ${path}` }
  if (!EXTENSIONS.has(extname(clean).toLowerCase()))
    return { error: `File type not allowed: ${path}. Allowed: ${[...EXTENSIONS].join(' ')}` }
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

/**
 * Writes the agent's files into the composition folder and nowhere else (ADR 0011). Validates everything
 * first, so a refused call writes nothing. Symlinks are never followed out of the folder.
 */
export async function writeCompositionFiles(
  root: string,
  files: readonly { path: string; content: string }[],
): Promise<Result> {
  const bytes = files.reduce((sum, f) => sum + Buffer.byteLength(f.content), 0)
  if (bytes > MAX_CALL_BYTES) return { ok: false, error: 'Too much content in one call; split it.' }
  const cleaned: { path: string; content: string }[] = []
  for (const f of files) {
    const c = cleanPath(f.path)
    if ('error' in c) return { ok: false, error: c.error }
    if (Buffer.byteLength(f.content) > MAX_FILE_BYTES)
      return { ok: false, error: `${f.path} is too large (limit ${MAX_FILE_BYTES} bytes).` }
    cleaned.push({ path: c.path, content: f.content })
  }
  await mkdir(root, { recursive: true })
  const realRoot = await realpath(root)
  for (const f of cleaned) {
    const target = join(root, f.path)
    const parent = await deepestRealParent(dirname(target), root)
    const inside = relative(realRoot, parent)
    if (inside.startsWith('..') || isAbsolute(inside) || inside.split(sep)[0] === '..')
      return { ok: false, error: `Path leaves the composition folder: ${f.path}` }
    const existing = await lstat(target).catch(() => undefined)
    if (existing?.isSymbolicLink())
      return { ok: false, error: `Refusing to write through a link: ${f.path}` }
  }
  for (const f of cleaned) {
    const target = join(root, f.path)
    await mkdir(dirname(target), { recursive: true })
    await writeFile(target, f.content)
  }
  return { ok: true, written: cleaned.map((f) => f.path) }
}
