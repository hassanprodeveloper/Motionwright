import { execFile } from 'node:child_process'
import { BrowserWindow } from 'electron'
import { terminalInvocation } from '@shared/claude-install'
import type { IpcEvent, IpcEventPayload } from '@shared/ipc/contract'

export function sendEvent<E extends IpcEvent>(event: E, payload: IpcEventPayload<E>): void {
  for (const win of BrowserWindow.getAllWindows()) win.webContents.send(event, payload)
}

/** Opens a terminal window for the guided fallback (the user pastes the command there). */
export function openTerminal(): void {
  const t = terminalInvocation(process.platform)
  if (t) execFile(t.file, t.args, { windowsHide: false }, () => undefined)
}
