import { createHash } from 'node:crypto'
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ATTACH_LIMITS, AttachmentRef, EXTENSION_OF } from '@shared/attachments'
import type { AttachmentSource, ImageMime } from '@shared/attachments'
import { insideFolder } from '../../outputs/paths'
import { checkImage, cleanName } from './check'

/**
 * What main needs from an image codec (kept from spec 026): a small preview and a scaled copy for the
 * model. The real one is Electron's `nativeImage` (moved from `src/main/attachments/images-electron.ts`).
 */
export type ImageTools = {
  /** A JPEG no larger than `edge` px on its long edge, or undefined when the image cannot be decoded. */
  thumbnail: (data: Buffer, edge: number) => Buffer | undefined
  /** A copy within the limits, for the model only; undefined when it cannot be made. */
  fit: (
    data: Buffer,
    mime: ImageMime,
    limits: { maxBytes: number; maxSide: number },
  ) => { mime: ImageMime; data: Buffer } | undefined
}

export type NewAttachment = {
  name: string
  data: Buffer
  source: AttachmentSource
  /** The element it was copied from (kept in `AttachmentRef.libraryId`). */
  elementId?: string
}

export type AddResult = { ok: true; ref: AttachmentRef } | { ok: false; reason: string }

export type AttachmentStoreDeps = { dataDir: string; images: ImageTools; newId: () => string }

/**
 * A session's attachments as plain files (spec 026 layout, moved into the session folder):
 * `<data>/sessions/<sid>/attachments/<id>.<ext>`, `<id>.thumb.jpg`, `<id>.json`. `AttachmentRef.file` is
 * `attachments/<id>.<ext>`, relative to the session folder. The type is sniffed from the bytes, never the
 * name; a refusal carries a plain reason (too large, not an image, a PDF, too large for the model).
 */
export type AttachmentStore = {
  add: (sessionId: string, input: NewAttachment) => Promise<AddResult>
  get: (sessionId: string, id: string) => Promise<AttachmentRef | undefined>
  list: (sessionId: string) => Promise<AttachmentRef[]>
  /** Removes the files unless `isSent` says the message went out; returns true when removed. */
  discard: (
    sessionId: string,
    id: string,
    isSent: (id: string) => Promise<boolean>,
  ) => Promise<boolean>
  /** Absolute path of the original, for main only. */
  pathOf: (sessionId: string, ref: Pick<AttachmentRef, 'file'>) => string
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function createAttachmentStore(deps: AttachmentStoreDeps): AttachmentStore {
  const sessionDir = (sid: string): string => {
    if (!UUID.test(sid)) throw new Error('This chat does not exist.')
    return join(deps.dataDir, 'sessions', sid)
  }
  const dir = (sid: string): string => join(sessionDir(sid), 'attachments')
  const get = async (sid: string, id: string): Promise<AttachmentRef | undefined> => {
    if (!UUID.test(id)) return undefined
    try {
      const raw = JSON.parse(await readFile(join(dir(sid), `${id}.json`), 'utf8')) as unknown
      const ref = AttachmentRef.safeParse(raw)
      return ref.success ? ref.data : undefined
    } catch {
      return undefined
    }
  }
  const pathOf = (sid: string, ref: Pick<AttachmentRef, 'file'>): string =>
    insideFolder(sessionDir(sid), ref.file)

  return {
    get,
    pathOf,
    list: async (sid) => {
      const names = await readdir(dir(sid)).catch((): string[] => [])
      const refs = await Promise.all(
        names.filter((n) => n.endsWith('.json')).map((n) => get(sid, n.slice(0, -5))),
      )
      return refs.filter((r): r is AttachmentRef => r !== undefined)
    },
    add: async (sid, input) => {
      const name = cleanName(input.name)
      const { data } = input
      const checked = checkImage(name, data, deps.images)
      if (!checked.ok) return checked
      const { seen } = checked
      const id = deps.newId()
      const file = `attachments/${id}.${EXTENSION_OF[seen.mime]}`
      const thumbData = deps.images.thumbnail(data, ATTACH_LIMITS.thumbEdge)
      const thumb = `attachments/${id}.thumb.jpg`
      const ref: AttachmentRef = {
        id,
        name,
        mime: seen.mime,
        bytes: data.length,
        width: seen.width,
        height: seen.height,
        sha256: createHash('sha256').update(data).digest('hex'),
        file,
        ...(thumbData ? { thumb } : {}),
        source: input.source,
        ...(input.elementId ? { libraryId: input.elementId } : {}),
      }
      await mkdir(dir(sid), { recursive: true })
      await writeFile(pathOf(sid, ref), data, { flag: 'wx' })
      if (thumbData) await writeFile(pathOf(sid, { file: thumb }), thumbData)
      await writeFile(join(dir(sid), `${id}.json`), JSON.stringify(ref, null, 2))
      return { ok: true, ref }
    },
    discard: async (sid, id, isSent) => {
      const ref = await get(sid, id)
      if (!ref || (await isSent(id))) return false
      const files = [ref.file, ref.thumb, `attachments/${id}.json`]
      await Promise.all(
        files.map((f) => (f ? rm(pathOf(sid, { file: f }), { force: true }) : undefined)),
      )
      return true
    },
  }
}
