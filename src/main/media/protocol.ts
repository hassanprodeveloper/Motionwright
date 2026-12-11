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

/** Serves outputs, elements, attachments (`<userData>/data`) and voice samples (`<userData>/tools`), ADR 0024. */
export function registerMediaProtocol(): void {
  const data = join(app.getPath('userData'), 'data')
  const tools = join(app.getPath('userData'), 'tools')
  protocol.handle(MEDIA_SCHEME, (request) =>
    serveMedia(data, request, undefined, undefined, undefined, tools),
  )
}
