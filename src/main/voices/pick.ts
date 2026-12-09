import { BrowserWindow, dialog } from 'electron'
import type { OpenDialogOptions } from 'electron'

async function pick(options: OpenDialogOptions): Promise<string | undefined> {
  const win = BrowserWindow.getFocusedWindow()
  const result = win
    ? await dialog.showOpenDialog(win, options)
    : await dialog.showOpenDialog(options)
  return result.canceled ? undefined : result.filePaths[0]
}

/** The native open dialog for a voice pack zip, shown in main over the focused window. */
export const pickPackFile = (): Promise<string | undefined> =>
  pick({
    title: 'Choose the voice pack',
    properties: ['openFile'],
    filters: [{ name: 'Voice pack', extensions: ['zip'] }],
  })

/** The native open dialog for the user's own voice clip. */
export const pickOwnVoiceFile = (): Promise<string | undefined> =>
  pick({
    title: 'Choose a clip of your voice',
    properties: ['openFile'],
    filters: [{ name: 'Audio', extensions: ['wav', 'mp3', 'm4a'] }],
  })
