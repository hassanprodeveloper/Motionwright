import { pathToFileURL } from 'node:url'
import { join } from 'node:path'

/** Where the app's own page lives: the dev server while developing, the built index.html when packaged. */
export type AppPages = { devUrl?: string | undefined; indexUrl: string }

type Details = { mediaTypes?: readonly string[] | undefined }

const originOf = (url: string): string | undefined => {
  try {
    return new URL(url).origin
  } catch {
    return undefined
  }
}

const isAppPage = (url: string, pages: AppPages): boolean => {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return false
  }
  if (parsed.protocol === 'file:') {
    parsed.hash = ''
    parsed.search = ''
    return parsed.href === pages.indexUrl
  }
  return pages.devUrl !== undefined && originOf(url) === originOf(pages.devUrl)
}

/** True only for audio-only media (the microphone) asked for by the app's own page (ADR 0026). */
export function isMicrophoneRequest(
  permission: string,
  url: string,
  details: Details,
  pages: AppPages,
): boolean {
  if (permission !== 'media' || !isAppPage(url, pages)) return false
  const types = details.mediaTypes
  return types === undefined || (types.length > 0 && types.every((t) => t === 'audio'))
}

/** The built renderer page as a file URL, for the packaged app. */
export const builtIndexUrl = (mainDir: string): string =>
  pathToFileURL(join(mainDir, '../renderer/index.html')).href

type Session = {
  setPermissionRequestHandler(
    handler: (
      webContents: unknown,
      permission: string,
      callback: (granted: boolean) => void,
      details: { requestingUrl?: string; mediaTypes?: Array<'video' | 'audio'> },
    ) => void,
  ): void
  setPermissionCheckHandler(
    handler: (
      webContents: unknown,
      permission: string,
      requestingOrigin: string,
      details: { requestingUrl?: string; mediaType?: string },
    ) => boolean,
  ): void
}

type Options = AppPages & {
  platform: NodeJS.Platform
  /** macOS only: shows the system microphone prompt the first time. */
  askMac: () => Promise<boolean>
}

/** Allows the microphone for the app's own page and denies every other permission request (ADR 0026). */
export function installPermissions(session: Session, options: Options): void {
  const pages: AppPages = { devUrl: options.devUrl, indexUrl: options.indexUrl }
  session.setPermissionRequestHandler((_wc, permission, callback, details) => {
    const allowed = isMicrophoneRequest(permission, details.requestingUrl ?? '', details, pages)
    if (!allowed) return callback(false)
    if (options.platform !== 'darwin') return callback(true)
    options.askMac().then(callback, () => callback(false))
  })
  session.setPermissionCheckHandler((_wc, permission, origin, details) =>
    isMicrophoneRequest(
      permission,
      details.requestingUrl ?? origin,
      // the check handler reports one `mediaType`; an unknown or missing one is not the microphone
      { mediaTypes: details.mediaType === 'audio' ? ['audio'] : [] },
      pages,
    ),
  )
}
