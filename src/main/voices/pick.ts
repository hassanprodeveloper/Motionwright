import { BrowserWindow, dialog } from 'electron'

/** The native open dialog for a voice pack zip, shown in main over the focused window. */
export async function pickPackFile(): Promise<string | undefined> {
  const options = {
    title: 'Choose the voice pack',
    properties: ['openFile' as const],
    filters: [{ name: 'Voice pack', extensions: ['zip'] }],
  }
  const win = BrowserWindow.getFocusedWindow()
  const result = win
    ? await dialog.showOpenDialog(win, options)
    : await dialog.showOpenDialog(options)
  return result.canceled ? undefined : result.filePaths[0]
}
