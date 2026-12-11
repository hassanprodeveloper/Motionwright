import type { Tombstone } from '@shared/tools/manifest'

/**
 * Removed tools (ADR 0021). Append when a tool is removed; never delete an entry. Empty at the harness
 * cutover: legacy sessions are wiped (PRD R9), so the pre-harness tool names need no tombstones.
 */
export const TOMBSTONES: readonly Tombstone[] = []
