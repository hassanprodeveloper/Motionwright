import { pathToFileURL } from 'node:url'
import type { Canvas } from '@shared/canvas'

/**
 * Injected into every page the browser opens (spec 009): no scripts, nothing remote, and only
 * local files or data for images and fonts. Checked with a real run on Chrome headless shell 158.
 */
export const OFFLINE_CSP =
  "default-src 'none'; img-src file: data:; style-src 'unsafe-inline' file:; font-src file: data:"

type Common = { page: string; out: string; profileDir: string }

/** Flags shared by every run: headless, every host name unresolvable (a second guard besides the CSP; `scriptEnabled=false` makes the capture write no file, so scripts are blocked by the CSP instead). */
const base = (profileDir: string): string[] => [
  '--headless',
  '--disable-gpu',
  '--hide-scrollbars',
  '--no-first-run',
  '--disable-extensions',
  '--host-resolver-rules=MAP * ~NOTFOUND',
  `--user-data-dir=${profileDir}`,
]

/** One PNG of the page at exactly the canvas size. */
export function screenshotArgs(c: Common & { canvas: Canvas }): string[] {
  return [
    ...base(c.profileDir),
    '--force-device-scale-factor=1',
    `--window-size=${c.canvas.width},${c.canvas.height}`,
    `--screenshot=${c.out}`,
    pathToFileURL(c.page).href,
  ]
}

/** The page printed to PDF, sized by its own `@page` rule. */
export function pdfArgs(c: Common): string[] {
  return [
    ...base(c.profileDir),
    '--no-pdf-header-footer',
    `--print-to-pdf=${c.out}`,
    pathToFileURL(c.page).href,
  ]
}
