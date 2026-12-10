import type { FontCheck } from '@shared/fonts'
import type { BrandDraft } from '@shared/brand-session'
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

/** The roles of the draft that hold a font file the user added; `propose_kit` keeps those unless the user asks (spec 048). */
export async function ownFonts(
  d: { id: string; fonts?: Partial<Pick<FontGate, 'check'>> },
  draft: BrandDraft,
): Promise<Partial<Record<'heading' | 'body', true>>> {
  const out: Partial<Record<'heading' | 'body', true>> = {}
  for (const role of ['heading', 'body'] as const) {
    const family = draft.fonts[role]
    if (!d.fonts?.check || !family) continue
    if ((await d.fonts.check(d.id, family)).origin === 'upload') out[role] = true
  }
  return out
}
