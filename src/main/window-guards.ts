import { pathToFileURL } from 'node:url'

/** Only these schemes may leave the app (ADR 0025). */
const EXTERNAL_SCHEMES = new Set(['https:', 'mailto:'])

/** True when `url` may be handed to the OS browser or mail app. */
export function isExternalAllowed(url: string): boolean {
  try {
    return EXTERNAL_SCHEMES.has(new URL(url).protocol)
  } catch {
    return false
  }
}

/** True when `url` is the app itself: the dev server origin, or the packaged index.html. */
export function isAppUrl(url: string, devUrl: string | undefined, indexHtmlPath: string): boolean {
  try {
    const u = new URL(url)
    if (devUrl) return u.origin === new URL(devUrl).origin
    return u.protocol === 'file:' && u.pathname === pathToFileURL(indexHtmlPath).pathname
  } catch {
    return false
  }
}
