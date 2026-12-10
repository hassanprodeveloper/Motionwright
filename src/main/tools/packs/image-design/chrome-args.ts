import { pathToFileURL } from 'node:url'
import type { Size } from '@shared/design-targets'

/**
 * Chrome headless shell flags, ported from `src/main/still/chrome-args.ts`. Every page copy gets the offline
 * CSP: no scripts, nothing remote, images and fonts only from local files or data URLs.
 */
export const OFFLINE_CSP =
  "default-src 'none'; img-src file: data:; style-src 'unsafe-inline' file:; font-src file: data:"

type Common = { page: string; out: string; profileDir: string }

/** Headless, every host name unresolvable (a second guard besides the CSP), a throwaway profile. */
const base = (profileDir: string): string[] => [
  '--headless',
  '--disable-gpu',
  '--hide-scrollbars',
  '--no-first-run',
  '--disable-extensions',
  '--host-resolver-rules=MAP * ~NOTFOUND',
  `--user-data-dir=${profileDir}`,
]

/** --headless, --disable-gpu, --hide-scrollbars, --host-resolver-rules=MAP * ~NOTFOUND, profile, scale 1,
 * --window-size=W,H, --screenshot=<out>, then the page's file URL. Chrome always writes PNG (lead decision):
 * `out` must end in .png, else throw. */
export function screenshotArgs(c: Common & { canvas: Size }): string[] {
  if (!c.out.toLowerCase().endsWith('.png')) {
    throw new Error(`Chrome writes PNG screenshots only; ${c.out} must end in .png.`)
  }
  return [
    ...base(c.profileDir),
    '--force-device-scale-factor=1',
    `--window-size=${c.canvas.width},${c.canvas.height}`,
    `--screenshot=${c.out}`,
    pathToFileURL(c.page).href,
  ]
}

/** Same base flags, --no-pdf-header-footer, --print-to-pdf=<out>, the page's file URL. */
export function pdfArgs(c: Common): string[] {
  return [
    ...base(c.profileDir),
    '--no-pdf-header-footer',
    `--print-to-pdf=${c.out}`,
    pathToFileURL(c.page).href,
  ]
}

/** Loads the page at the canvas size and prints the DOM after scripts ran (layout measurement). */
export function dumpDomArgs(c: { page: string; profileDir: string; canvas: Size }): string[] {
  return [
    ...base(c.profileDir),
    '--force-device-scale-factor=1',
    `--window-size=${c.canvas.width},${c.canvas.height}`,
    '--dump-dom',
    pathToFileURL(c.page).href,
  ]
}

/** JPG is made from Chrome's PNG by ffmpeg: -y -i <png> -q:v 2 <jpg> (quality 2 = near lossless). */
export const jpegArgs = (png: string, jpg: string): string[] => ['-y', '-i', png, '-q:v', '2', jpg]
