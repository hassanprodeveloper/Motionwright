import { fontStateText } from '@shared/fonts'
import type { KitFontSet } from '@shared/ipc/harness/contract-brand'
import type { FontGate } from '../../../fonts/gate'
import { fontOf } from './choices'
import type { BrandKitStore } from './store'

export type KitFontDeps = { kits: Pick<BrandKitStore, 'get' | 'update'>; gate: Pick<FontGate, 'ensure'> }

/**
 * Sets the heading or body font of a saved kit (spec 057 AC-8). Same usable gate as a draft's font (a catalogue
 * font is downloaded into the library first); a refusal changes nothing. The store saves the kit atomically.
 */
export async function setKitFont(
  { kits, gate }: KitFontDeps,
  kitId: string,
  role: 'heading' | 'body',
  family: string,
): Promise<KitFontSet> {
  const kit = await kits.get(kitId)
  if (!kit) return { ok: false, message: 'That brand kit no longer exists.' }
  const check = await gate.ensure(family, kit.name)
  if (check.state === 'unusable')
    return { ok: false, check, message: `${fontStateText(check)} The kit was not changed.` }
  const updated = await kits.update(kitId, { fonts: { [role]: fontOf(check) } })
  if (!updated) return { ok: false, message: 'That brand kit no longer exists.' }
  return { ok: true, check, kit: updated, message: `${check.family} is now the ${role} font.` }
}
