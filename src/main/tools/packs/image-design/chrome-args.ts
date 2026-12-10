import type { Size } from '@shared/design-targets'
import { notImplemented } from '../../../harness/not-implemented'

/**
 * Chrome headless shell flags, ported from `src/main/still/chrome-args.ts`. Every page copy gets the offline
 * CSP: no scripts, nothing remote, images and fonts only from local files or data URLs.
 */
export const OFFLINE_CSP =
  "default-src 'none'; img-src file: data:; style-src 'unsafe-inline' file:; font-src file: data:"

type Common = { page: string; out: string; profileDir: string }

/** --headless, --disable-gpu, --hide-scrollbars, --host-resolver-rules=MAP * ~NOTFOUND, profile, scale 1,
 * --window-size=W,H, --screenshot=<out>, then the page's file URL. Chrome always writes PNG (lead decision):
 * `out` must end in .png, else throw. */
export const screenshotArgs: (c: Common & { canvas: Size }) => string[] = () =>
  notImplemented('screenshotArgs')

/** Same base flags, --no-pdf-header-footer, --print-to-pdf=<out>, the page's file URL. */
export const pdfArgs: (c: Common) => string[] = () => notImplemented('pdfArgs')

/** JPG is made from Chrome's PNG by ffmpeg: -y -i <png> -q:v 2 <jpg> (quality 2 = near lossless). */
export const jpegArgs: (png: string, jpg: string) => string[] = () => notImplemented('jpegArgs')
