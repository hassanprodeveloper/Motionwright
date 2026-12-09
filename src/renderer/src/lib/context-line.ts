import { DESTINATIONS } from '@shared/generation'
import type { Generation } from '@shared/generation'
import type { MessageBlock } from '@shared/blocks'
import { kindLabel } from './start-view'

type Result = Extract<MessageBlock, { type: 'result' }>

export type ContextInput = {
  generation: Generation | null
  /** Name of the brand kit of the newest version; undefined when none is chosen yet. */
  brandKitName?: string
  /** Web research on for this chat (app switch and chat switch both on). */
  isResearchOn: boolean
}

/** The small line under the composer: what this chat makes, with which brand kit, and whether it may search the web. */
export function contextParts({ generation, brandKitName, isResearchOn }: ContextInput): string[] {
  if (!generation) return []
  const destination =
    DESTINATIONS.find((d) => d.id === generation.destination)?.label ?? generation.destination
  return [
    `${kindLabel(generation.kind)} · ${destination}`,
    ...(brandKitName ? [`Brand kit: ${brandKitName}`] : []),
    isResearchOn ? 'Web research on' : 'Web research off',
  ]
}

/** "Created v2 · draft · 1080×1920": the compact result line. */
export function createdLine(b: Result): string {
  const what = b.media && b.media !== 'video' ? b.media : b.stage
  return `Created ${b.versionId} · ${what} · ${b.width}×${b.height}`
}
