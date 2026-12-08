import type { IpcHandlers } from '../register'
import { appHandlers } from './app'

/** Compose per-domain handler groups here. TypeScript errors if a contract channel is missing. */
export const handlers: IpcHandlers = { ...appHandlers }
