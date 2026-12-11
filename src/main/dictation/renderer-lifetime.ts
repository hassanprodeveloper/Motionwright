import type { BrowserWindow } from 'electron'

/**
 * Runs `discard` when the window's page goes away (closed, crashed, reloaded or navigated), so a dictation
 * never keeps recording audio for a page that can no longer stop it (Orca's `abortWhenRendererGone`).
 */
export function discardWhenRendererGone(win: BrowserWindow, discard: () => void): void {
  win.once('closed', discard)
  win.webContents.on('render-process-gone', discard)
  win.webContents.on('did-start-navigation', (details) => {
    if (details.isMainFrame && !details.isSameDocument) discard()
  })
}
