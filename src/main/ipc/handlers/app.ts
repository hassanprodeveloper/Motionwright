import { app } from 'electron'
import type { IpcHandlers } from '../register'

export const appHandlers: Pick<IpcHandlers, 'app:getInfo' | 'app:ping'> = {
  'app:getInfo': () => ({
    name: app.getName(),
    version: app.getVersion(),
    platform: process.platform,
  }),
  'app:ping': ({ message }) => ({ reply: `pong: ${message}` }),
}
