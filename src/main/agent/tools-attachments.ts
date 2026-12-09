import { copyFile, mkdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { EXTENSION_OF } from '@shared/attachments'
import type { AttachmentRef } from '@shared/attachments'
import { createHash } from 'node:crypto'
import type { ToolResult } from './port'

type Deps = {
  /** The generation's `composition` folder; images are copied into its `assets` folder. */
  compositionDir: string
  attachments: {
    list: () => Promise<AttachmentRef[]>
    get: (id: string) => Promise<AttachmentRef | undefined>
    pathOf: (ref: AttachmentRef) => string
  }
}

const describeRef = (r: AttachmentRef): string =>
  `${r.id}: "${r.name}", ${String(r.width)}x${String(r.height)} ${EXTENSION_OF[r.mime]}, ${String(Math.round(r.bytes / 1024))} KB, from ${r.source}`

/** A plain lowercase file stem: letters, digits and dashes only, so it can never leave the assets folder. */
export function safeStem(name: string): string {
  const stem = (name.replace(/\\/g, '/').split('/').pop() ?? '').replace(/\.[^.]*$/, '')
  return (
    stem
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'image'
  )
}

const sha = (data: Buffer): string => createHash('sha256').update(data).digest('hex')

/** list_attachments and use_attachment (spec 026): the agent never gets file access, only these two. */
export function createAttachmentTools({ compositionDir, attachments }: Deps) {
  return {
    list: async (): Promise<ToolResult> => {
      const refs = await attachments.list()
      if (refs.length === 0)
        return { ok: true, message: 'No images are attached to this generation.' }
      return { ok: true, message: `Attached images:\n${refs.map(describeRef).join('\n')}` }
    },
    use: async (input: { id: string; name?: string }): Promise<ToolResult> => {
      const ref = await attachments.get(input.id)
      if (!ref)
        return {
          ok: false,
          error: 'No attached image with that id. Call list_attachments to see the ids.',
        }
      const source = attachments.pathOf(ref)
      const data = await readFile(source).catch(() => undefined)
      if (!data) return { ok: false, error: `${ref.name} is no longer on disk.` }
      const dir = join(compositionDir, 'assets')
      await mkdir(dir, { recursive: true })
      const stem = safeStem(input.name ?? ref.name)
      const ext = EXTENSION_OF[ref.mime]
      for (let n = 1; n < 100; n++) {
        const file = `${stem}${n === 1 ? '' : `-${String(n)}`}.${ext}`
        const target = join(dir, file)
        try {
          await copyFile(source, target, 1) // COPYFILE_EXCL: never overwrite another image
        } catch {
          const existing = await readFile(target).catch(() => undefined)
          if (!existing || sha(existing) !== sha(data)) continue
        }
        return {
          ok: true,
          message: `Copied "${ref.name}" to assets/${file} (${String(ref.width)}x${String(ref.height)} px, ${ext}). Use it in the composition with <img src="assets/${file}"> or a CSS url("assets/${file}"). It is only in the composition once you write it into the files yourself.`,
        }
      }
      return { ok: false, error: 'Too many images share that name. Pass a different name.' }
    },
  }
}
