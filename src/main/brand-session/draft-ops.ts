import type { BrandKit, BrandKitInput } from '@shared/brand'
import type { BrandDraft, SessionEdit } from '@shared/brand-session'

/** The draft of an improve session starts as the kit itself; every value counts as the user's own. */
export const draftOfKit = (kit: BrandKit): BrandDraft => ({
  name: kit.name,
  colors: { ...kit.colors },
  fonts: { heading: kit.fonts.heading.family, body: kit.fonts.body.family },
  tone: kit.tone,
  style: kit.style,
  sources: {
    name: 'user',
    tone: 'user',
    'fonts.heading': 'user',
    'fonts.body': 'user',
    ...Object.fromEntries(Object.keys(kit.colors).map((k) => [`colors.${k}`, 'user'] as const)),
  },
})

/** A hand edit in the panel: any valid value, with the user as its source. Pure. */
export function applyEdit(d: BrandDraft, patch: SessionEdit): BrandDraft {
  const sources = { ...d.sources }
  const next: BrandDraft = { ...d, colors: { ...d.colors }, fonts: { ...d.fonts }, sources }
  if (patch.name !== undefined) {
    next.name = patch.name
    sources.name = 'user'
  }
  if (patch.tone !== undefined) {
    next.tone = patch.tone
    sources.tone = 'user'
  }
  for (const [k, v] of Object.entries(patch.colors ?? {})) {
    if (!v) continue
    next.colors[k as keyof BrandDraft['colors']] = v.toLowerCase()
    sources[`colors.${k}`] = 'user'
  }
  for (const [k, v] of Object.entries(patch.fonts ?? {})) {
    if (!v) continue
    next.fonts[k as 'heading' | 'body'] = v
    if (next.fontFiles?.[k as 'heading' | 'body']) {
      next.fontFiles = { ...next.fontFiles }
      delete next.fontFiles[k as 'heading' | 'body']
    }
    sources[`fonts.${k}`] = 'user'
  }
  return next
}

/** The part of a kit the draft can change, in the shape the kit is saved with; used to skip a save that changes nothing. */
export const inputOf = (kit: BrandKit): BrandKitInput => ({
  name: kit.name,
  colors: kit.colors,
  fonts: { heading: { family: kit.fonts.heading.family }, body: { family: kit.fonts.body.family } },
  style: kit.style,
  voice: kit.voice,
  tone: kit.tone,
})
