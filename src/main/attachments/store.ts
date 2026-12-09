import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { ATTACH_LIMITS, ATTACH_TYPES_LABEL, AttachmentRef, EXTENSION_OF } from '@shared/attachments'
import type { AttachmentSource } from '@shared/attachments'
import type { ImageTools } from './images'
import { sniffImage } from './sniff'

export type NewAttachment = {
  name: string
  data: Buffer
  source: AttachmentSource
  libraryId?: string
}

export type AddResult = { ok: true; ref: AttachmentRef } | { ok: false; reason: string }

type Deps = { folderOf: (generationId: string) => string; images: ImageTools }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const mb = (n: number): string => `${String(Math.round((n / 1024 / 1024) * 10) / 10)} MB`

const cleanName = (name: string): string =>
  basename(name.replace(/\\/g, '/'))
    .split('')
    .filter((c) => c.charCodeAt(0) > 31)
    .join('')
    .trim()
    .slice(0, 120) || 'Pasted image.png'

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
      if (data.length > ATTACH_LIMITS.maxBytes)
        return { ok: false, reason: `${name} is larger than ${mb(ATTACH_LIMITS.maxBytes)}.` }
      const seen = sniffImage(data)
      if (!seen)
        return {
          ok: false,
          reason: /^%PDF/.test(data.toString('latin1', 0, 5))
            ? `${name} is a PDF. PDFs cannot be attached yet; use ${ATTACH_TYPES_LABEL}.`
            : `${name} is not a supported image. Use ${ATTACH_TYPES_LABEL}.`,
        }
      const tooBig = data.length > ATTACH_LIMITS.modelBytes
      const tooWide = Math.max(seen.width, seen.height) > ATTACH_LIMITS.maxSide
      if (
        (tooBig || tooWide) &&
        !images.fit(data, seen.mime, {
          maxBytes: ATTACH_LIMITS.modelBytes,
          maxSide: ATTACH_LIMITS.modelEdge,
        })
      )
        return {
          ok: false,
          reason: `${name} is too large for Claude (${mb(data.length)}, ${String(seen.width)}x${String(seen.height)}) and cannot be scaled down here. Use a png or jpeg under ${mb(ATTACH_LIMITS.modelBytes)}.`,
        }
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
