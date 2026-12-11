import { open, stat } from 'node:fs/promises'
import { basename, extname } from 'node:path'
import type { Element, ElementKind } from '@shared/elements'
import type { ImportRejection } from '@shared/assets/library'
import { IMPORT_RULES } from '@shared/assets/library'
import { checkImport, nameFromFile } from './rules'
import type { Probe } from './rules'
import type { ElementStore } from './store'

const HEAD_BYTES = 64 * 1024

/** The first bytes of a file; an svg is read whole (at most the logo limit) so `<script` is found anywhere. */
async function headOf(path: string, bytes: number): Promise<Buffer> {
  const want =
    extname(path).toLowerCase() === '.svg'
      ? Math.min(bytes, IMPORT_RULES.logo.maxBytes)
      : HEAD_BYTES
  const handle = await open(path, 'r')
  try {
    const buf = Buffer.alloc(Math.max(0, Math.min(want, bytes)))
    const { bytesRead } = await handle.read(buf, 0, buf.length, 0)
    return buf.subarray(0, bytesRead)
  } finally {
    await handle.close()
  }
}

export type ImportOne = { added: Element } | { rejected: ImportRejection }

/** Checks one file with the import rules and copies it into the library; never throws for a bad file. */
export async function importFile(
  deps: { store: ElementStore; probe: Probe },
  kind: ElementKind,
  path: string,
  shownName = basename(path),
): Promise<ImportOne> {
  try {
    const bytes = (await stat(path)).size
    const facts = { name: shownName, bytes, head: await headOf(path, bytes) }
    const result = await checkImport(kind, facts, () => deps.probe(path))
    if (!result.ok) return { rejected: { name: shownName, reason: result.reason } }
    const added = await deps.store.add({
      kind,
      name: nameFromFile(shownName),
      from: path,
      source: 'upload',
      ...(result.seconds ? { seconds: result.seconds } : {}),
    })
    return { added }
  } catch {
    return { rejected: { name: shownName, reason: `"${shownName}" could not be read.` } }
  }
}

/** Output kinds that may be pinned, and the element kinds each may become (AC-24). */
export const PIN_KINDS: Partial<Record<string, readonly ElementKind[]>> = {
  image: ['image', 'logo'],
  logo: ['logo', 'image'],
  audio: ['voice', 'music'],
  video: ['video'],
}

export function checkPin(outputKind: string, kind: ElementKind): void {
  const allowed = PIN_KINDS[outputKind]
  if (!allowed) throw new Error(`A ${outputKind} output cannot be pinned to the library.`)
  if (!allowed.includes(kind))
    throw new Error(`This ${outputKind} output can be pinned as ${allowed.join(' or ')} only.`)
}
