import { BrowserWindow, dialog, nativeImage } from 'electron'
import type { NativeImage, OpenDialogOptions } from 'electron'
import { z } from 'zod'
import type { ElementKind } from '@shared/elements'
import type { ImageTools } from '../../assets/attachments/store'
import type { Probe } from '../../elements/rules'
import type { CreativeHost } from '../../verify/host'
import type { Native } from './types'

const FILTERS: Record<ElementKind, { name: string; extensions: string[] }> = {
  image: { name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'] },
  logo: { name: 'Logos', extensions: ['png', 'jpg', 'jpeg', 'webp', 'svg'] },
  font: { name: 'Fonts', extensions: ['ttf', 'otf', 'woff2'] },
  voice: { name: 'Audio', extensions: ['mp3', 'wav', 'm4a', 'ogg', 'flac'] },
  music: { name: 'Audio', extensions: ['mp3', 'wav', 'm4a', 'ogg', 'flac'] },
  video: { name: 'Video', extensions: ['mp4', 'mov', 'webm'] },
}

const scaled = (img: NativeImage, edge: number): NativeImage => {
  const { width, height } = img.getSize()
  const longest = Math.max(width, height)
  if (longest <= edge) return img
  const k = edge / longest
  return img.resize({
    width: Math.max(1, Math.round(width * k)),
    height: Math.max(1, Math.round(height * k)),
    quality: 'best',
  })
}

/** Electron's own decoder: png and jpeg everywhere; webp and gif only where the platform decodes them. */
const imageTools: ImageTools = {
  thumbnail: (data, edge) => {
    const img = nativeImage.createFromBuffer(data)
    return img.isEmpty() ? undefined : scaled(img, edge).toJPEG(80)
  },
  fit: (data, mime, { maxBytes, maxSide }) => {
    const img = nativeImage.createFromBuffer(data)
    if (img.isEmpty()) return undefined
    const small = scaled(img, maxSide)
    if (mime === 'image/png') {
      const out = small.toPNG()
      if (out.length <= maxBytes) return { mime, data: out }
    }
    for (const quality of [85, 70, 50]) {
      const out = small.toJPEG(quality)
      if (out.length <= maxBytes) return { mime: 'image/jpeg', data: out }
    }
    return undefined
  },
}

const open = async (options: OpenDialogOptions): Promise<string[]> => {
  const win = BrowserWindow.getFocusedWindow()
  const r = win ? await dialog.showOpenDialog(win, options) : await dialog.showOpenDialog(options)
  return r.canceled ? [] : r.filePaths
}

const Probed = z.object({
  format: z.object({ duration: z.coerce.number().optional() }).optional(),
  streams: z.array(z.object({ codec_type: z.string() })).default([]),
})

/** Length and streams of a media file through the installed ffprobe. */
const probeWith =
  (host: CreativeHost, ffprobe: () => Promise<string | undefined>): Probe =>
  async (file) => {
    const bin = await ffprobe()
    if (!bin) throw new Error('ffprobe is not installed. Open Setup to install it, then retry.')
    const args = [
      '-v',
      'error',
      '-show_entries',
      'format=duration:stream=codec_type',
      '-of',
      'json',
      file,
    ]
    const r = await host.run({ file: bin, args }, { signal: new AbortController().signal })
    const info = Probed.parse(JSON.parse(r.stdout))
    return {
      seconds: info.format?.duration ?? 0,
      hasAudio: info.streams.some((s) => s.codec_type === 'audio'),
      hasVideo: info.streams.some((s) => s.codec_type === 'video'),
    }
  }

/** The Electron side of the harness: dialogs, image codec, ffprobe. */
export const createNative = (
  host: CreativeHost,
  modulePath: (id: string) => Promise<string | undefined>,
): Native => ({
  imageTools,
  saveFile: async ({ defaultName, extension }) => {
    const options = {
      defaultPath: defaultName,
      filters: [{ name: extension, extensions: [extension] }],
    }
    const win = BrowserWindow.getFocusedWindow()
    const r = win ? await dialog.showSaveDialog(win, options) : await dialog.showSaveDialog(options)
    return r.canceled ? undefined : r.filePath
  },
  chooseFolder: async () => (await open({ properties: ['openDirectory', 'createDirectory'] }))[0],
  exportTarget: async () => {
    const r = await dialog.showSaveDialog({
      defaultPath: 'Motionwright backup.zip',
      filters: [{ name: 'Zip', extensions: ['zip'] }],
    })
    return r.canceled ? undefined : r.filePath
  },
  pickElementFiles: (kind) =>
    open({ properties: ['openFile', 'multiSelections'], filters: [FILTERS[kind]] }),
  pickImages: () => open({ properties: ['openFile', 'multiSelections'], filters: [FILTERS.image] }),
  probe: probeWith(host, () => modulePath('ffprobe')),
})
