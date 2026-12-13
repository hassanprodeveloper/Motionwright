import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { OFFLINE_CSP, screenshotArgs } from '../tools/packs/image-design/chrome-args'
import type { CreativeHost } from './host'

/** Contact sheet (spec 051): one small PNG grid the agent looks at instead of full media. */
export const CONTACT_SHEET_WIDTH = 1280
export const DEFAULT_VIDEO_FRAMES = 6
/** Sizes a logo is shown at, to judge legibility small. */
export const LOGO_PREVIEW_SIZES = [16, 32, 64, 256] as const
/** One grid cell is a quarter of the sheet width; more columns make a wider sheet. */
const CELL_WIDTH = CONTACT_SHEET_WIDTH / 4
const LABEL_HEIGHT = 28
const GAP = 8

export const contactSheetPath = (sessionDir: string, outputId: string, versionId: string): string =>
  join(sessionDir, 'verify', outputId, versionId, 'contact-sheet.png')

/** `count` times evenly spread over (0, seconds), never the exact end (the last frame may be black). */
export const frameTimes = (seconds: number, count: number): number[] =>
  Array.from({ length: count }, (_, i) => Math.round(((i + 0.5) * seconds * 1000) / count) / 1000)

export type SheetCell = { src: string; label: string; width?: number; height?: number }

const escape = (s: string): string => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

/** Tallest cell aspect (height / width), so every image fits its cell; square when unknown. */
const aspect = (cells: readonly SheetCell[]): number =>
  Math.max(1, ...cells.map((c) => (c.width && c.height ? c.height / c.width : 1)))

const sheetSize = (cells: readonly SheetCell[], columns: number) => {
  const rows = Math.max(1, Math.ceil(cells.length / columns))
  return {
    width: columns * (CELL_WIDTH + GAP),
    height: rows * (Math.ceil(CELL_WIDTH * aspect(cells)) + LABEL_HEIGHT + GAP),
  }
}

/**
 * A static page laying the cells out in a grid CONTACT_SHEET_WIDTH wide, each with its label under it
 * (time, page number or pixel size). Local file srcs only; escapes labels.
 */
export function contactSheetHtml(cells: readonly SheetCell[], columns: number): string {
  const items = cells
    .map((c) => {
      const w = c.width && c.width < CELL_WIDTH ? c.width : CELL_WIDTH
      const src = escape(pathToFileURL(c.src).href)
      return `<figure><img src="${src}" width="${w}" alt=""><figcaption>${escape(c.label)}</figcaption></figure>`
    })
    .join('')
  const style = `html,body{margin:0;background:#202024;color:#f4f4f5;font:14px sans-serif}
main{display:grid;grid-template-columns:repeat(${columns},${CELL_WIDTH}px);gap:${GAP}px;padding:${GAP / 2}px}
figure{margin:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end}
img{max-width:${CELL_WIDTH}px;height:auto;background:repeating-conic-gradient(#3a3a40 0 25%,#2a2a30 0 50%) 0 0/16px 16px}
figcaption{height:${LABEL_HEIGHT}px;line-height:${LABEL_HEIGHT}px}`
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${OFFLINE_CSP}"><style>${style}</style></head><body><main>${items}</main></body></html>`
}

/** Writes the page to a temp file next to `out` and screenshots it with Chrome; returns `out`. */
export async function makeContactSheet(
  host: CreativeHost,
  req: {
    browser: string
    cells: readonly SheetCell[]
    columns: number
    out: string
    signal: AbortSignal
  },
): Promise<string> {
  await mkdir(dirname(req.out), { recursive: true })
  const page = join(dirname(req.out), 'contact-sheet.html')
  await writeFile(page, contactSheetHtml(req.cells, req.columns))
  const profileDir = await mkdtemp(join(tmpdir(), 'mw-sheet-'))
  try {
    const canvas = sheetSize(req.cells, req.columns)
    const args = screenshotArgs({ page, out: req.out, profileDir, canvas })
    const r = await host.run({ file: req.browser, args }, { signal: req.signal })
    if (r.code !== 0) {
      throw new Error(
        `Chrome could not make the contact sheet (code ${r.code}): ${r.stderr.trim().slice(-300)}`,
      )
    }
    return req.out
  } finally {
    await rm(profileDir, { recursive: true, force: true })
  }
}

/** Checkerboard the same size as the frame, drawn over it so transparent areas show (S5). */
const CHECKER =
  "geq=r='if(mod(floor(X/16)+floor(Y/16),2),200,140)':g='if(mod(floor(X/16)+floor(Y/16),2),200,140)':b='if(mod(floor(X/16)+floor(Y/16),2),200,140)':a=255"

/**
 * ffmpeg args that grab one frame at `seconds` as a PNG scaled to `width` px wide. With `alpha` the frame is
 * composited on a checkerboard (WebM alpha needs the libvpx-vp9 decoder; the native one drops the plane).
 */
export const keyframeArgs = (
  video: string,
  seconds: number,
  out: string,
  width: number,
  alpha = false,
): string[] => [
  '-y',
  ...(alpha && /\.webm$/i.test(video) ? ['-c:v', 'libvpx-vp9'] : []),
  '-ss',
  String(seconds),
  '-i',
  video,
  '-frames:v',
  '1',
  ...(alpha
    ? [
        '-filter_complex',
        `[0:v]scale=${width}:-2,format=rgba,split[a][b];[b]${CHECKER}[c];[c][a]overlay=format=auto`,
      ]
    : ['-vf', `scale=${width}:-2`]),
  out,
]
