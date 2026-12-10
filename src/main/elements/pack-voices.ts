import type { Element } from '@shared/elements'
import { todo } from '../assets/pending'

/** Prefix of pack element ids: `pack-<catalogue id>`, never a UUID, so they cannot clash with uploads. */
export const PACK_ID_PREFIX = 'pack-'

/**
 * The installed voice-pack samples as read-only `voice` elements with source `pack` (lead decision,
 * kernel v2). Built in Phase 1 on `src/shared/voice-samples.ts` (catalogue) and `src/main/voices/pack.ts`
 * (`samplePath`, installed check). No pack installed → no elements.
 */
export type PackVoices = {
  /** One element per catalogue sample that is installed; `file` is `voice-pack/<sample file>` (under tools). */
  list: () => Promise<Element[]>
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
