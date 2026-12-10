import type { Element } from '@shared/elements'
import { todo } from '../assets/pending'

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

export function createPackVoices(deps: PackVoicesDeps): PackVoices {
  return {
    list: () => todo('PackVoices.list', deps),
    path: (id) => todo('PackVoices.path', id),
    url: (id) => todo('PackVoices.url', id),
  }
}
