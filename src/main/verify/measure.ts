import { randomBytes } from 'node:crypto'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Size } from '@shared/design-targets'
import { Layout } from '@shared/verify'
import { OFFLINE_CSP, dumpDomArgs } from '../tools/packs/image-design/chrome-args'
import { writePageCopy } from '../tools/packs/image-design/page-copy'
import type { CreativeHost } from './host'
import { measureSource } from './measure-script'

/**
 * Layout measurement in Chrome headless (`--dump-dom`): a copy of the page gets MEASURE_SCRIPT, which walks
 * the DOM and writes a JSON Layout into `<script type="application/json" id="mw-layout">`. Offline: the copy's
 * CSP allows only that inline script (by nonce) and local files. Pages (linkedin-document sections, carousel
 * slides) are measured with `page` set.
 */
export const MEASURE_SCRIPT_ID = 'mw-layout'

/** The inline script injected into the page copy. Text is cut to 200 chars; at most 1000 boxes. */
export const measureScript = (): string => measureSource(MEASURE_SCRIPT_ID)

/** Reads the Layout back out of the dumped DOM; throws a readable error when it is missing or invalid. */
export function parseMeasuredDom(dom: string): Layout {
  const re = new RegExp(
    `<script[^>]*\\bid=["']?${MEASURE_SCRIPT_ID}["']?[^>]*>([\\s\\S]*?)</script>`,
    'i',
  )
  const json = re.exec(dom)?.[1]
  if (json === undefined)
    throw new Error('The page layout could not be measured: no layout in the page.')
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    throw new Error('The page layout could not be measured: the layout is not readable.')
  }
  const r = Layout.safeParse(parsed)
  if (!r.success) throw new Error('The page layout could not be measured: the layout is invalid.')
  return r.data
}

export type MeasureRequest = {
  browser: string
  pages: string[]
  canvas: Size
  workRoot: string
  signal: AbortSignal
  /** Extra head HTML per page (a PDF post's pages are one file shifted per page). */
  heads?: string[]
}

async function measurePage(
  host: CreativeHost,
  req: MeasureRequest,
  page: string,
  tmp: string,
  i: number,
): Promise<Layout> {
  const nonce = randomBytes(12).toString('base64url')
  const csp = `${OFFLINE_CSP}; script-src 'nonce-${nonce}'`
  const copy = await writePageCopy({
    source: page,
    workRoot: req.workRoot,
    tmpDir: tmp,
    name: `${i}.html`,
    csp,
    headExtra: req.heads?.[i] ?? '',
  })
  if (!copy.ok) throw new Error(copy.error)
  const tag = `<script nonce="${nonce}">${measureScript()}</script>`
  const html = await readFile(copy.file, 'utf8')
  await writeFile(
    copy.file,
    /<\/body>/i.test(html)
      ? html.replace(/<\/body>(?![\s\S]*<\/body>)/i, `${tag}</body>`)
      : html + tag,
  )
  const args = dumpDomArgs({
    page: copy.file,
    profileDir: join(tmp, `profile-${i}`),
    canvas: req.canvas,
  })
  const r = await host.run({ file: req.browser, args }, { signal: req.signal })
  if (r.code !== 0)
    throw new Error(
      `Chrome could not measure the page (code ${r.code}): ${r.stderr.trim().slice(-300)}`,
    )
  return parseMeasuredDom(r.stdout)
}

/** Measures every page (one browser run each) and merges them into one Layout with page indexes. */
export async function measureLayout(host: CreativeHost, req: MeasureRequest): Promise<Layout> {
  const tmp = await mkdtemp(join(tmpdir(), 'mw-measure-'))
  try {
    const boxes: Layout['boxes'] = []
    for (const [i, page] of req.pages.entries()) {
      const layout = await measurePage(host, req, page, tmp, i)
      boxes.push(...layout.boxes.map((b) => ({ ...b, page: i })))
    }
    return { canvas: req.canvas, boxes: boxes.slice(0, 1000) }
  } finally {
    await rm(tmp, { recursive: true, force: true })
  }
}
