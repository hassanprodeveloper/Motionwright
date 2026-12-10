import { notImplemented } from '../not-implemented'

/** File inside the session folder that pins the system prompt for the session's lifetime. */
export const SYSTEM_PROMPT_FILE = 'system-prompt.md'

/**
 * The fixed system prompt (spec 047 AC-12): `harnessRules()`, a blank line, a "Tool packs" heading and
 * one `- <line>` per pack from `Catalog.packLines()`, sorted, duplicates removed. Pure: the same pack lines
 * give the same bytes.
 */
export const buildSystemPrompt: (packLines: readonly string[]) => string = () =>
  notImplemented('buildSystemPrompt')

/**
 * Returns the session's system prompt, byte-identical for the session's lifetime (spec 047 AC-13,
 * ADR 0021 cache safety). The first call writes `build()` to `<sessionDir>/system-prompt.md`; later calls
 * return the file's bytes unchanged even when packs changed since. Rebuilt (session-lost) turns use it too.
 */
export const sessionSystemPrompt: (
  sessionDir: string,
  build: () => string,
) => Promise<string> = () => notImplemented('sessionSystemPrompt')
