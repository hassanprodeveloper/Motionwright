import { randomUUID } from 'node:crypto'
import type { BrandKit } from '@shared/brand-kit'
import type { ToolContext } from '../../types'
import { snapshotKit } from './snapshot'

/** What happens after a draft saved itself (spec 057 AC-10); the tools and the IPC buttons each supply their own. */
export type SavedPorts = {
  /** The kit becomes version 1 of a brand-kit output in the chat. */
  snapshot: (kit: BrandKit) => Promise<void>
  /** The chat uses the kit from now on. */
  apply: (kitId: string) => Promise<void>
  /** A line in the chat. */
  note: (text: string) => Promise<void>
}

export const savedText = (kit: BrandKit): string =>
  `Your kit "${kit.name}" is complete and was saved. It is now this chat's brand kit.`

export async function announceSaved(ports: SavedPorts, kit: BrandKit): Promise<void> {
  await ports.snapshot(kit)
  await ports.apply(kit.id)
  await ports.note(savedText(kit))
}

/** The ports of a running tool. */
export const savedPortsOf = (ctx: ToolContext): SavedPorts => ({
  snapshot: async (kit) => {
    await snapshotKit(ctx, kit, 'Saved automatically')
  },
  apply: async (kitId) => {
    await ctx.updateState({ brandKitId: kitId })
  },
  note: async (text) => {
    await ctx.emit({ type: 'note', id: randomUUID(), text })
  },
})
