import { createReadStream, createWriteStream } from 'node:fs'
import { rename, rm } from 'node:fs/promises'
import { extname, join } from 'node:path'
import type { ExportProgress } from '@shared/storage'
import { ZipFile } from 'yazl'
import type { StorageFs } from './fs'
import { walk } from './walk'

type Deps = {
  /** The user-data folder. */
  root: string
  fs: StorageFs
  /** Opens the save dialog in main; undefined when the user cancels. */
  dialog: () => Promise<string | undefined>
  appVersion: string
  now: () => Date
  emit: (progress: ExportProgress) => void
  /** Test hook: write every entry in ZIP64 format, as a file over 4 GB needs. */
  forceZip64?: boolean
}

type Item = { real: string; zip: string }

// Already compressed: deflating these only costs time.
const STORED = new Set(['.mp4', '.mov', '.webm', '.png', '.jpg', '.jpeg', '.mp3', '.m4a', '.zip'])

/** Trash, render temp folders and downloaded modules are left out (spec 016). */
const skipped = (segments: string[]): boolean =>
  segments.includes('.trash') || segments.includes('.render') || segments[0] === 'trash'

/**
 * Exports the data folder and settings as one zip (ADR 0009): streamed with yazl, written to a `.partial`
 * file that is renamed when complete and deleted on cancel or failure. Paths in the zip use `/`.
 */
export function createExporter({ root, fs, dialog, appVersion, now, emit, forceZip64 }: Deps) {
  let running: { cancel: () => void } | undefined

  const collect = async (): Promise<{ items: Item[]; generations: number }> => {
    const items: Item[] = [{ real: join(root, 'settings.json'), zip: 'settings.json' }]
    const data = join(root, 'data')
    await walk(fs, data, (segments) => {
      if (!skipped(segments))
        items.push({ real: join(data, ...segments), zip: ['data', ...segments].join('/') })
    })
    const exists = await fs
      .list(join(root, 'settings.json').replace(/[^/\\]+$/, ''))
      .catch(() => [])
    const settings = exists.some((e) => e.name === 'settings.json')
    const generations = (await fs.list(join(data, 'generations')).catch(() => [])).filter(
      (e) => e.kind === 'dir',
    ).length
    return { items: settings ? items : items.slice(1), generations }
  }

  return {
    cancel: (): void => running?.cancel(),
    run: async (): Promise<{ saved: boolean }> => {
      if (running) throw new Error('An export is already running.')
      const target = await dialog()
      if (!target) return { saved: false }
      const partial = `${target}.partial`
      emit({ stage: 'counting', doneFiles: 0, totalFiles: 0 })
      const { items, generations } = await collect()
      const total = items.length
      const zip = new ZipFile()
      const out = createWriteStream(partial)
      let done = 0
      let cancelled = false
      const finished = new Promise<void>((resolve, reject) => {
        running = {
          cancel: () => {
            cancelled = true
            zip.outputStream.unpipe(out)
            out.destroy()
            reject(new Error('cancelled'))
          },
        }
        zip.on('error', reject)
        zip.outputStream.on('error', reject)
        out.on('error', reject)
        out.on('close', resolve)
      })
      zip.outputStream.pipe(out)
      for (const item of items)
        zip.addReadStreamLazy(
          item.zip,
          {
            compress: !STORED.has(extname(item.zip).toLowerCase()),
            forceZip64Format: forceZip64 ?? false,
          },
          (cb) => {
            done += 1
            emit({ stage: 'writing', doneFiles: done, totalFiles: total })
            const stream = createReadStream(item.real)
            stream.on('error', (error) => zip.emit('error', error))
            cb(null, stream)
          },
        )
      const manifest = {
        app: 'Motionwright',
        appVersion,
        exportedAt: now().toISOString(),
        generations,
        files: total,
      }
      zip.addBuffer(Buffer.from(JSON.stringify(manifest, null, 2)), 'motionwright-export.json')
      zip.end({ forceZip64Format: forceZip64 ?? false, comment: '' })
      try {
        await finished
        if (cancelled) throw new Error('cancelled')
        await rename(partial, target)
        emit({ stage: 'done', doneFiles: total, totalFiles: total })
        return { saved: true }
      } catch (error) {
        out.destroy()
        await rm(partial, { force: true })
        if (cancelled) {
          emit({ stage: 'cancelled', doneFiles: done, totalFiles: total })
          return { saved: false }
        }
        const message = error instanceof Error ? error.message : String(error)
        emit({ stage: 'failed', doneFiles: done, totalFiles: total, error: message })
        throw error
      } finally {
        running = undefined
      }
    },
  }
}
