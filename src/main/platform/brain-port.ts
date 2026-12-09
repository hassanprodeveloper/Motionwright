import type { DestinationId } from '@shared/presets/schema'
import type { ChapterInput, Fact, Issue } from '@shared/platform'

export type MetadataInput = {
  destination: DestinationId
  title?: string
  description?: string
  chapters?: readonly ChapterInput[]
  /** Length of the video in seconds, so the last chapter can be checked. */
  videoSeconds?: number
}

/**
 * Platform brain (ADR 0003): guidance text and code checks for one destination family.
 * The agent never imports an adapter; the app wires one in.
 */
export type PlatformBrain = {
  /** The craft guide and the official facts, or null when no pack covers the destination. */
  guidance: (input: { destination: DestinationId }) => { guide: string; facts: Fact[] } | null
  /** Issues against the platform's published limits; empty for a destination without a pack. */
  check: (input: MetadataInput) => Issue[]
}
