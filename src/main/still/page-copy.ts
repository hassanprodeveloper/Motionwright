import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { OFFLINE_CSP } from './chrome-args'

type Input = {
  /** The composition page to copy. */
  source: string
  compositionDir: string
  tmpDir: string
  name: string
  /** HTML put at the start of the head (for example an `@page` rule). */
  headExtra?: string
}

export type PageCopy = { ok: true; file: string } | { ok: false; error: string }

const SCHEME = /^[a-z][a-z0-9+.-]*:/i

/** Every file the page points at: src, poster, stylesheet links and CSS url(...). */
function references(html: string): string[] {
  const found: string[] = []
  for (const m of html.matchAll(/\b(?:src|poster)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi))
    found.push(m[1] ?? m[2] ?? '')
  for (const m of html.matchAll(/<link\b[^>]*>/gi))
    for (const h of m[0].matchAll(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/gi))
      found.push(h[1] ?? h[2] ?? '')
  for (const m of html.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s]*))\s*\)/gi))
    found.push(m[1] ?? m[2] ?? m[3] ?? '')
  for (const m of html.matchAll(/@import\s+(?:"([^"]*)"|'([^']*)')/gi))
    found.push(m[1] ?? m[2] ?? '')
  return found.map((r) => r.trim()).filter(Boolean)
}

/** The reference that leaves the composition folder, if any. Remote ones are left for the policy and network guard. */
function escaping(html: string, source: string, compositionDir: string): string | undefined {
  for (const ref of references(html)) {
    if (ref.startsWith('#') || /^data:/i.test(ref)) continue
    if (ref.startsWith('//') || (SCHEME.test(ref) && !/^file:/i.test(ref))) continue
    const path = decodeURIComponent(ref.replace(/^file:\/\//i, '').replace(/[?#].*$/, ''))
    const target = resolve(dirname(source), path)
    const inside = relative(compositionDir, target)
    if (inside.startsWith('..') || resolve(inside) === inside) return ref
  }
  return undefined
}

/**
 * Writes the copy of a page that the browser opens: a `<base>` so relative files still resolve, the offline
 * policy, and optional extra head HTML. The composition folder itself is never changed. A reference to a
 * file outside the composition folder is an error the agent can fix.
 */
export async function writePageCopy(input: Input): Promise<PageCopy> {
  const html = await readFile(input.source, 'utf8')
  const bad = escaping(html, input.source, input.compositionDir)
  if (bad)
    return {
      ok: false,
      error: `The page points at "${bad}", which is outside the composition folder. Use files inside the composition folder only.`,
    }
  const baseHref = `${pathToFileURL(dirname(input.source)).href}/`
  const head = `<base href="${baseHref}"><meta http-equiv="Content-Security-Policy" content="${OFFLINE_CSP}">${input.headExtra ?? ''}`
  const text = /<head[^>]*>/i.test(html)
    ? html.replace(/<head[^>]*>/i, (tag) => tag + head)
    : `<!doctype html><html><head>${head}</head><body>${html}</body></html>`
  await mkdir(input.tmpDir, { recursive: true })
  const file = join(input.tmpDir, input.name)
  await writeFile(file, text)
  return { ok: true, file }
}
