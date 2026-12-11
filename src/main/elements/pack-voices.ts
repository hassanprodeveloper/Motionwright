import { open, stat } from 'node:fs/promises'
import type { Element } from '@shared/elements'
import { VOICE_SAMPLES, findVoiceSample } from '@shared/voice-samples'
import { VOICE_PACK_ID, VOICE_PACK_VERSION, samplePath } from '../voices/pack'
import { wavSeconds } from './wav'

/** Prefix of pack element ids: `pack-<catalogue id>`, never a UUID, so they cannot clash with uploads. */
export const PACK_ID_PREFIX = 'pack-'

/** A pack voice plus its file size (`ElementView.bytes`), read with `stat` when listed. */
export type PackElement = Element & { bytes: number }

/**
 * The installed voice-pack samples as read-only `voice` elements with source `pack` (lead decision,
 * kernel v2). Built in Phase 1 on `src/shared/voice-samples.ts` (catalogue) and `src/main/voices/pack.ts`
 * (`samplePath`, installed check). No pack installed → no elements.
 */
export type PackVoices = {
  /**
   * One element per installed catalogue sample, `seconds` from `wavSeconds` of the sample's header.
   * Exception to kernel `Element.file` ("inside the app data folder"): pack files live under `<tools>`, so
   * `file` is `tools:voice-pack/<version>/<sample file>` and is never served by the `element` media host (ADR 0024);
   * the renderer uses `url` (`voice-sample` host) and tools use `path`.
   */
  list: () => Promise<PackElement[]>
  /** Absolute path of a pack element's file, or undefined when the id is unknown or the pack is gone. */
  path: (elementId: string) => Promise<string | undefined>
  /** `app-media://voice-sample/<catalogue id>` (existing host, ADR 0016 amendment spec 038). */
  url: (elementId: string) => string
}

export type PackVoicesDeps = {
  /** `<userData>/tools`. */
  toolsDir: string
  /** True when the voice pack module is installed and healthy. */
  installed: () => Promise<boolean>
}

const HEAD_BYTES = 4096
const catalogueId = (elementId: string): string => elementId.slice(PACK_ID_PREFIX.length)

async function readHead(path: string): Promise<Buffer> {
  const handle = await open(path, 'r')
  try {
    const buf = Buffer.alloc(HEAD_BYTES)
    const { bytesRead } = await handle.read(buf, 0, HEAD_BYTES, 0)
    return buf.subarray(0, bytesRead)
  } finally {
    await handle.close()
  }
}

export function createPackVoices(deps: PackVoicesDeps): PackVoices {
  const pathOf = async (elementId: string): Promise<string | undefined> => {
    if (!elementId.startsWith(PACK_ID_PREFIX) || !(await deps.installed())) return undefined
    const path = samplePath(deps.toolsDir, catalogueId(elementId))
    return path && (await stat(path).catch(() => undefined))?.isFile() ? path : undefined
  }
  const elementOf = async (id: string): Promise<PackElement | undefined> => {
    const sample = findVoiceSample(id)
    const path = samplePath(deps.toolsDir, id)
    const facts = path ? await stat(path).catch(() => undefined) : undefined
    if (!sample || !path || !facts?.isFile()) return undefined
    const seconds = wavSeconds(await readHead(path), facts.size)
    return {
      id: `${PACK_ID_PREFIX}${sample.id}`,
      kind: 'voice',
      name: sample.name,
      file: `tools:${VOICE_PACK_ID}/${VOICE_PACK_VERSION}/${sample.file}`,
      source: 'pack',
      ...(seconds ? { seconds } : {}),
      tags: [],
      createdAt: facts.mtime.toISOString(),
      bytes: facts.size,
    }
  }
  return {
    list: async () => {
      if (!(await deps.installed())) return []
      const all = await Promise.all(VOICE_SAMPLES.map((s) => elementOf(s.id)))
      return all.filter((e): e is PackElement => e !== undefined)
    },
    path: pathOf,
    url: (elementId) => `app-media://voice-sample/${encodeURIComponent(catalogueId(elementId))}`,
  }
}
