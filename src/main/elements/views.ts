import { stat } from 'node:fs/promises'
import { basename } from 'node:path'
import type { Element } from '@shared/elements'
import type { ElementView, ImportBatch } from '@shared/assets/library'
import { elementMediaUrl } from '@shared/assets/media-url'
import type { ImportOne } from './importer'
import type { PackElement, PackVoices } from './pack-voices'
import type { ElementStore } from './store'

/** A library element as the renderer sees it: its `app-media://element/…` address and file size. */
export const viewOf = async (store: ElementStore, e: Element): Promise<ElementView> => ({
  ...e,
  url: elementMediaUrl(e.id, basename(e.file)),
  bytes: await store.bytes(e).catch(() => 0),
})

/** A pack voice: the `voice-sample` address and the size of the sample file on disk. */
export async function packViewOf(packs: PackVoices, e: PackElement): Promise<ElementView> {
  const path = await packs.path(e.id)
  const size = path ? (await stat(path).catch(() => undefined))?.size : undefined
  return { ...e, url: packs.url(e.id), bytes: size ?? e.bytes }
}

/** Import results as the batch the renderer gets. */
export async function batchOf(store: ElementStore, results: ImportOne[]): Promise<ImportBatch> {
  const added = await Promise.all(
    results.flatMap((r) => ('added' in r ? [viewOf(store, r.added)] : [])),
  )
  return { added, rejected: results.flatMap((r) => ('rejected' in r ? [r.rejected] : [])) }
}
