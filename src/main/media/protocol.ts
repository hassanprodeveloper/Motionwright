import { join } from 'node:path'
import { app, protocol } from 'electron'
import { serveMedia } from './serve'

export const MEDIA_SCHEME = 'app-media'

/** Must run before the app is ready. Grants the scheme streaming and fetch only; no window flag changes (ADR 0016). */
export function registerMediaScheme(): void {
  protocol.registerSchemesAsPrivileged([
    { scheme: MEDIA_SCHEME, privileges: { standard: true, stream: true, supportFetchAPI: true } },
  ])
}

/** Serves rendered videos from `<userData>/data/generations` to the renderer's video player. */
export function registerMediaProtocol(): void {
  const root = join(app.getPath('userData'), 'data', 'generations')
  const library = join(app.getPath('userData'), 'data', 'libraries')
  const brand = join(app.getPath('userData'), 'data', 'brand-kits')
  const sessions = join(app.getPath('userData'), 'data', 'brand-sessions')
  const tools = join(app.getPath('userData'), 'tools')
  protocol.handle(MEDIA_SCHEME, (request) =>
    serveMedia(root, request, library, brand, sessions, tools),
  )
}
