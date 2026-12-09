import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ATTACH_LIMITS, AttachmentRef, EXTENSION_OF } from '@shared/attachments'
import type { AttachmentSource } from '@shared/attachments'
import { checkImage, cleanName } from './check'
import type { ImageTools } from './images'

export type NewAttachment = {
  name: string
  data: Buffer
  source: AttachmentSource
  libraryId?: string
}

export type AddResult = { ok: true; ref: AttachmentRef } | { ok: false; reason: string }

type Deps = { folderOf: (generationId: string) => string; images: ImageTools }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
/**
 * A generation's attachments as plain files: `attachments/<id>.<ext>`, `<id>.thumb.jpg`, `<id>.json`
 * (spec 026). Everything is validated from the bytes; a refusal always carries a plain reason.
 */
export function createAttachmentStore({ folderOf, images }: Deps) {
  const dir = (generationId: string): string => join(folderOf(generationId), 'attachments')

  const get = async (generationId: string, id: string): Promise<AttachmentRef | undefined> => {
    if (!UUID.test(id)) return undefined
    try {
      const ref = AttachmentRef.safeParse(
        JSON.parse(await readFile(join(dir(generationId), `${id}.json`), 'utf8')),
      )
      return ref.success ? ref.data : undefined
    } catch {
      return undefined
    }
  }

  return {
    get,
    /** Absolute path of an attachment's original, for main only (never sent to the renderer). */
    pathOf: (generationId: string, ref: Pick<AttachmentRef, 'file'>): string =>
      join(folderOf(generationId), ref.file),
    list: async (generationId: string): Promise<AttachmentRef[]> => {
      const names = await readdir(dir(generationId)).catch(() => [])
      const refs = await Promise.all(
        names.filter((n) => n.endsWith('.json')).map((n) => get(generationId, n.slice(0, -5))),
      )
      return refs.filter((r): r is AttachmentRef => r !== undefined)
    },
    add: async (generationId: string, input: NewAttachment): Promise<AddResult> => {
      const name = cleanName(input.name)
      const { data } = input
      const checked = checkImage(name, data, images)
      if (!checked.ok) return checked
      const { seen } = checked
      const id = randomUUID()
      const file = `attachments/${id}.${EXTENSION_OF[seen.mime]}`
      const thumbData = images.thumbnail(data, ATTACH_LIMITS.thumbEdge)
      const ref: AttachmentRef = {
        id,
        name,
        mime: seen.mime,
        bytes: data.length,
        width: seen.width,
        height: seen.height,
        sha256: createHash('sha256').update(data).digest('hex'),
        file,
        ...(thumbData ? { thumb: `attachments/${id}.thumb.jpg` } : {}),
        source: input.source,
        ...(input.libraryId ? { libraryId: input.libraryId } : {}),
      }
      await mkdir(dir(generationId), { recursive: true })
      const base = folderOf(generationId)
      await writeFile(join(base, file), data, { flag: 'wx' })
      if (thumbData) await writeFile(join(base, `attachments/${id}.thumb.jpg`), thumbData)
      await writeFile(join(dir(generationId), `${id}.json`), JSON.stringify(ref, null, 2))
      return { ok: true, ref }
    },
    /** Deletes an unsent attachment's files. False when it is already in the chat or unknown. */
    discard: async (
      generationId: string,
      id: string,
      isSent: (id: string) => Promise<boolean>,
    ): Promise<boolean> => {
      const ref = await get(generationId, id)
      if (!ref || (await isSent(id))) return false
      await Promise.all(
        [ref.file, ref.thumb, `attachments/${id}.json`].map((f) =>
          f ? rm(join(folderOf(generationId), f), { force: true }) : undefined,
        ),
      )
      return true
    },
  }
}
export type AttachmentStore = ReturnType<typeof createAttachmentStore>
