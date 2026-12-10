import type { Session } from '@shared/sessions'
import { notImplemented } from '../not-implemented'

/** Agent profiles with a system prompt. Only the chat agent exists now; sub-agents come later. */
export const AGENT_PROFILES = ['main'] as const

/** File inside the session folder that pins the system prompt for the session's lifetime. */
export const SYSTEM_PROMPT_FILE = 'system-prompt.md'

/**
 * The fixed system prompt (spec 047 AC-12): `harnessRules()`, a blank line, a "Tool packs" heading and
 * one `- <line>` per pack from `Catalog.packLines()`, sorted, duplicates removed. Pure: the same pack lines
 * give the same bytes. `profile` is the session's `Session.profile` (AC-43); any profile other than `main` throws
 * `Error('Unknown agent profile: <profile>')`.
 */
export const buildSystemPrompt: (
  packLines: readonly string[],
  profile?: Session['profile'],
) => string = () => notImplemented('buildSystemPrompt')

/**
 * Returns the session's system prompt, byte-identical for the session's lifetime (spec 047 AC-13,
 * ADR 0021 cache safety). The first call writes `build()` to `<sessionDir>/system-prompt.md`; later calls
 * return the file's bytes unchanged even when packs changed since. Rebuilt (session-lost) turns use it too.
 */
export const sessionSystemPrompt: (
  sessionDir: string,
  build: () => string,
) => Promise<string> = () => notImplemented('sessionSystemPrompt')
