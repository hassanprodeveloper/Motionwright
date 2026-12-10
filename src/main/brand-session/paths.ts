import { join } from 'node:path'
import { app } from 'electron'

/** Where brand kit sessions live; attachments of a session are kept in its folder too (spec 048). */
export const brandSessionsRoot = (): string =>
  join(app.getPath('userData'), 'data', 'brand-sessions')
