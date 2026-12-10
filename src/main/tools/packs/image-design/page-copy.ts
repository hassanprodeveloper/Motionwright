import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { OFFLINE_CSP } from './chrome-args'

/**
 * The copy of a page the browser opens (ported from `src/main/still/page-copy.ts`): `<base>` to the source
 * folder, the offline CSP and optional head HTML (`@page` size for PDF). Any src/href/url()/@import that
 * resolves outside the work folder is refused with a fix; remote URLs are left to the CSP.
 */
export type PageCopy = { ok: true; file: string } | { ok: false; error: string }

const SCHEME = /^[a-z][a-z0-9+.-]*:/i

/** Every file the page points at: src, poster, href (links, SVG uses), CSS url(...) and @import. */
function references(html: string): string[] {
  const found: string[] = []
  for (const m of html.matchAll(/\b(?:src|poster|href|xlink:href)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi))
    found.push(m[1] ?? m[2] ?? '')
  for (const m of html.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s]*))\s*\)/gi))
    found.push(m[1] ?? m[2] ?? m[3] ?? '')
  for (const m of html.matchAll(/@import\s+(?:"([^"]*)"|'([^']*)')/gi))
    found.push(m[1] ?? m[2] ?? '')
  return found.map((r) => r.trim()).filter(Boolean)
}

/** The reference that leaves the work folder, if any. Remote ones are left to the CSP and network guard. */
function escaping(html: string, source: string, workRoot: string): string | undefined {
  for (const ref of references(html)) {
    if (ref.startsWith('#') || /^data:/i.test(ref)) continue
    if (ref.startsWith('//') || (SCHEME.test(ref) && !/^file:/i.test(ref))) continue
    const path = decodeURIComponent(ref.replace(/^file:\/\//i, '').replace(/[?#].*$/, ''))
    const inside = relative(workRoot, resolve(dirname(source), path))
    if (inside.startsWith('..') || isAbsolute(inside)) return ref
  }
  return undefined
}

export async function writePageCopy(input: {
  source: string
  workRoot: string
  tmpDir: string
  name: string
  headExtra?: string
  /** Replaces the offline CSP (layout measurement allows its own inline script). */
  csp?: string
}): Promise<PageCopy> {
  const html = await readFile(input.source, 'utf8')
  const bad = escaping(html, input.source, input.workRoot)
  if (bad) {
    return {
      ok: false,
      error: `The page points at "${bad}", which is outside the work folder. Copy the file into the work folder (assets/) and point at it there.`,
    }
  }
  const baseHref = `${pathToFileURL(dirname(input.source)).href}/`
  const csp = input.csp ?? OFFLINE_CSP
  const head = `<base href="${baseHref}"><meta http-equiv="Content-Security-Policy" content="${csp}">${input.headExtra ?? ''}`
  const text = /<head[^>]*>/i.test(html)
    ? html.replace(/<head[^>]*>/i, (tag) => tag + head)
    : `<!doctype html><html><head>${head}</head><body>${html}</body></html>`
  await mkdir(input.tmpDir, { recursive: true })
  const file = join(input.tmpDir, input.name)
  await writeFile(file, text)
  return { ok: true, file }
}
