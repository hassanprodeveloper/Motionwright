import { execFile } from 'node:child_process'
import { join } from 'node:path'
import { BrowserWindow, dialog } from 'electron'
import { z } from 'zod'
import type { ModuleService } from '../modules/service'
import { createOwnVoices, OWN_EXTENSIONS } from './own'
import type { Probe } from './own'
import { createOwnStore, OWN_VOICES_DIR } from './own-store'

const Probed = z.object({
  format: z.object({ duration: z.coerce.number().optional() }).optional(),
  streams: z.array(z.object({ codec_type: z.string() })).default([]),
})

const exec = (file: string, args: string[]): Promise<string> =>
  new Promise((resolve, reject) =>
    execFile(file, args, { timeout: 60_000, windowsHide: true }, (e, out) =>
      e ? reject(e) : resolve(out),
    ),
  )

/** Length and sound check through the installed ffprobe. */
const probeWith =
  (ffprobe: () => Promise<string | undefined>): Probe =>
  async (file) => {
    const bin = await ffprobe()
    if (!bin) throw new Error('Set up the render tools first.')
    const args = [
      '-v',
      'error',
      '-show_entries',
      'format=duration:stream=codec_type',
      '-of',
      'json',
    ]
    const info = Probed.parse(JSON.parse(await exec(bin, [...args, '-i', `file:${file}`])))
    return {
      seconds: info.format?.duration ?? 0,
      hasAudio: info.streams.some((s) => s.codec_type === 'audio'),
    }
  }

const pickClip = async (): Promise<string | undefined> => {
  const options = {
    title: 'Choose a clip of your voice',
    properties: ['openFile' as const],
    filters: [{ name: 'Audio', extensions: OWN_EXTENSIONS }],
  }
  const win = BrowserWindow.getFocusedWindow()
  const r = win ? await dialog.showOpenDialog(win, options) : await dialog.showOpenDialog(options)
  return r.canceled ? undefined : r.filePaths[0]
}

/** The own-voice store and service on `<data>/own-voices`, using the installed ffmpeg and ffprobe. */
export function createRealOwnVoices(dataDir: string, modules: Pick<ModuleService, 'pathOf'>) {
  const store = createOwnStore(join(dataDir, OWN_VOICES_DIR))
  const own = createOwnVoices({
    store,
    probe: probeWith(() => modules.pathOf('ffprobe')),
    ffmpeg: () => modules.pathOf('ffmpeg'),
    run: async (file, args) => void (await exec(file, args)),
    pickFile: pickClip,
  })
  return { store, own }
}
