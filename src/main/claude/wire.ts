import { homedir } from 'node:os'
import { BrowserWindow } from 'electron'
import type { IpcEvent, IpcEventPayload } from '@shared/ipc/contract'
import type { SettingsStore } from '../settings/store'
import { candidatePaths, existingFiles } from './locate'
import { createRun } from './probe'
import { createClaudeService } from './service'

export function sendEvent<E extends IpcEvent>(event: E, payload: IpcEventPayload<E>): void {
  for (const win of BrowserWindow.getAllWindows()) win.webContents.send(event, payload)
}

/** Real-process wiring of the Claude service (the only place that touches Electron and the OS). */
export function createRealClaudeService(store: SettingsStore) {
  return createClaudeService({
    store,
    run: createRun(10_000),
    loginRun: createRun(5 * 60_000),
    findCandidates: async (savedPath) =>
      existingFiles(
        candidatePaths({
          platform: process.platform,
          home: homedir(),
          pathEnv: process.env['PATH'] ?? '',
          appData: process.env['APPDATA'],
          savedPath,
        }),
      ),
    onChange: (status) => sendEvent('claude:statusChanged', status),
  })
}
