import type { SuggestPaletteInput } from '@shared/brand-palette'
import type { Proposal } from './types'

/** Colours the user keeps are the main colour, then the accent, then the second colour. */
const ORDER = ['primary', 'accent', 'secondary'] as const

/**
 * "Keep my colour" (spec 049): the mode `keep` is the seed mode with the kept colours as seeds. For other modes the
 * proposals are corrected afterwards by `applyKeep`.
 */
export function withKeep(req: SuggestPaletteInput): SuggestPaletteInput {
  const keep = req.keep ?? []
  if (req.mode === 'keep') return { ...req, mode: 'seed', seed: keep }
  if (keep.length && (req.mode === 'seed' || req.mode === 'harmony')) return { ...req, seed: keep }
  return req
}

/** Puts the kept colours over a proposal from a source that does not know them; everything else stays generated. */
export function applyKeep(p: Proposal, keep: readonly string[] | undefined): Proposal {
  if (!keep?.length) return p
  const next = { ...p, keep: [...p.keep] }
  keep.forEach((hex, i) => {
    const role = ORDER[i]
    if (!role) return
    next[role] = hex.toLowerCase()
    if (!next.keep.includes(role)) next.keep.push(role)
  })
  if (keep[0]) next.tint = keep[0].toLowerCase()
  return next
}
