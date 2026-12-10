import type { FontCheck } from '@shared/fonts'
import type { FontGate } from '../fonts/gate'

type Roles = Partial<Record<'heading' | 'body', string | undefined>>

/**
 * The usable check for each font the agent wants (spec 048, task 7). A catalogue font is downloaded into the
 * session here, so the tool result can say it is included with the kit. `use_font` uses the same function.
 */
export async function checkFonts(
  d: { id: string; fonts?: Pick<FontGate, 'ensure'> },
  wanted: Roles | undefined,
  brandName: string,
): Promise<Partial<Record<'heading' | 'body', FontCheck>> | undefined> {
  const gate = d.fonts
  if (!gate || !wanted) return undefined
  const out: Partial<Record<'heading' | 'body', FontCheck>> = {}
  for (const role of ['heading', 'body'] as const) {
    const family = wanted[role]
    if (family) out[role] = await gate.ensure(d.id, family, brandName)
  }
  return out
}
