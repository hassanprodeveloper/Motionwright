import { createReadStream, createWriteStream } from 'node:fs'
import { access, rename, rm } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { ZipFile } from 'yazl'
import type { ExportProgress } from '@shared/assets/storage'
import { realFs } from './fs'
import { walk } from './walk'

export type ExportDeps = {
  /** The user-data folder. */
  root: string
  /** Opens the save dialog in main; undefined when the user cancels. */
  dialog: () => Promise<string | undefined>
  appVersion: string
  now: () => Date
  emit: (progress: ExportProgress) => void
}

type Item = { real: string; zip: string }

// Already compressed: deflating these only costs time.
const STORED = new Set(['.mp4', '.mov', '.webm', '.png', '.jpg', '.jpeg', '.mp3', '.m4a', '.zip'])

/** Trash and render temp folders are left out; `tools/` is never walked (ADR 0009 note). */
const skipped = (segments: string[]): boolean =>
  segments[0] === 'trash' || segments.includes('.render') || segments.includes('work')

async function collect(root: string): Promise<Item[]> {
  const items: Item[] = []
  const settings = join(root, 'settings.json')
  if (
    await access(settings).then(
      () => true,
      () => false,
    )
  )
    items.push({ real: settings, zip: 'settings.json' })
  const data = join(root, 'data')
  await walk(realFs, data, (segments) => {
    if (!skipped(segments))
      items.push({ real: join(data, ...segments), zip: ['data', ...segments].join('/') })
  })
  return items
}

/**
 * Exports `settings.json` and `data/` as one zip (ADR 0009), streamed with yazl to a `.partial` file that is
 * renamed when complete and deleted on cancel or failure. Paths in the zip use `/`.
 */
export function createExporter(deps: ExportDeps) {
  let running: { cancel: () => void } | undefined

  const write = async (target: string): Promise<{ saved: boolean }> => {
    const partial = `${target}.partial`
    deps.emit({ stage: 'counting', doneFiles: 0, totalFiles: 0 })
    const items = await collect(deps.root)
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
        { compress: !STORED.has(extname(item.zip).toLowerCase()) },
        (cb) => {
          done += 1
          deps.emit({ stage: 'writing', doneFiles: done, totalFiles: total })
          const stream = createReadStream(item.real)
          stream.on('error', (error) => zip.emit('error', error))
          cb(null, stream)
        },
      )
    zip.end({
      forceZip64Format: false,
      comment: `Motionwright ${deps.appVersion} export ${deps.now().toISOString()}`,
    })
    try {
      await finished
      if (cancelled) throw new Error('cancelled')
      await rename(partial, target)
      deps.emit({ stage: 'done', doneFiles: total, totalFiles: total })
      return { saved: true }
    } catch (error) {
      out.destroy()
      await rm(partial, { force: true })
      if (cancelled) {
        deps.emit({ stage: 'cancelled', doneFiles: done, totalFiles: total })
        return { saved: false }
      }
      const message = error instanceof Error ? error.message : String(error)
      deps.emit({ stage: 'failed', doneFiles: done, totalFiles: total, error: message })
      throw error
    }
  }

  return {
    cancel: (): void => running?.cancel(),
    run: async (): Promise<{ saved: boolean }> => {
      if (running) throw new Error('An export is already running.')
      running = { cancel: () => undefined }
      try {
        const target = await deps.dialog()
        return target ? await write(target) : { saved: false }
      } finally {
        running = undefined
      }
    },
  }
}
