import { HexColor } from '@shared/brand'
import type { BrandKit, BrandKitInput } from '@shared/brand'

/** What the editor form holds while the user types: plain strings, checked before saving. */
export type KitDraft = {
  name: string
  primary: string
  secondary: string
  accent: string
  background: string
  text: string
  headingFamily: string
  bodyFamily: string
  /** Style pack id, or '' for none. */
  style: string
  /** Voice id, or '' for none. */
  voiceId: string
  voiceSpeed: number
  /** The old preset voice id the kit named before the presets were removed, or '' (spec 038). */
  removedVoice: string
  tone: string
}

const COLORS = ['primary', 'secondary', 'accent', 'background', 'text'] as const
const COLOR_LABELS: Record<(typeof COLORS)[number], string> = {
  primary: 'Main colour',
  secondary: 'Second colour',
  accent: 'Accent colour',
  background: 'Background colour',
  text: 'Text colour',
}

export const colorFields = COLORS.map((key) => ({ key, label: COLOR_LABELS[key] }))

export const emptyDraft = (): KitDraft => ({
  name: '',
  primary: '#1a1a2e',
  secondary: '#4a4e69',
  accent: '#e8590c',
  background: '#ffffff',
  text: '#111111',
  headingFamily: 'sans-serif',
  bodyFamily: 'sans-serif',
  style: '',
  voiceId: '',
  voiceSpeed: 1,
  removedVoice: '',
  tone: '',
})

export const draftFromKit = (kit: BrandKit): KitDraft => ({
  name: kit.name,
  ...kit.colors,
  headingFamily: kit.fonts.heading.family,
  bodyFamily: kit.fonts.body.family,
  style: kit.style ?? '',
  voiceId: kit.voice?.id ?? '',
  voiceSpeed: kit.voice?.speed ?? 1,
  removedVoice: kit.removedVoice ?? '',
  tone: kit.tone,
})

/** True while the kit's old preset voice is gone and no replacement is chosen: the editor says so. */
export const voiceUnavailable = (d: KitDraft): boolean => d.removedVoice !== '' && d.voiceId === ''

export const inputFromDraft = (d: KitDraft): BrandKitInput => ({
  name: d.name.trim(),
  colors: {
    primary: d.primary,
    secondary: d.secondary,
    accent: d.accent,
    background: d.background,
    text: d.text,
  },
  fonts: {
    heading: { family: d.headingFamily.trim() },
    body: { family: d.bodyFamily.trim() },
  },
  style: d.style || null,
  voice: d.voiceId ? { id: d.voiceId, speed: d.voiceSpeed } : null,
  tone: d.tone,
})

/** Plain reasons Save is disabled; empty when the draft can be saved. */
export function kitProblems(d: KitDraft): string[] {
  const out: string[] = []
  if (d.name.trim().length === 0) out.push('Enter a name.')
  else if (d.name.trim().length > 60) out.push('Use at most 60 characters for the name.')
  for (const { key, label } of colorFields)
    if (!HexColor.safeParse(d[key]).success) out.push(`${label} must look like #rrggbb.`)
  if (d.headingFamily.trim().length === 0) out.push('Enter a heading font name.')
  if (d.bodyFamily.trim().length === 0) out.push('Enter a body font name.')
  if (d.tone.length > 200) out.push('Keep the tone under 200 characters.')
  return out
}

/** A CSS font-family value for a family name, with a generic fallback and no way to break out of the quotes. */
export const fontFamilyCss = (family: string): string =>
  `"${family.replace(/["\\;{}]/g, '').trim()}", sans-serif`

const colorOr = (value: string, fallback: string): string =>
  HexColor.safeParse(value).success ? value : fallback

/** The preview card's own colours; an invalid colour while typing falls back to the theme so nothing breaks. */
export const previewStyle = (d: KitDraft) => ({
  background: colorOr(d.background, 'var(--color-background)'),
  color: colorOr(d.text, 'var(--color-text)'),
})

export const styleLabel = (
  id: string | null,
  styles: readonly { id: string; name: string }[],
): string => styles.find((s) => s.id === id)?.name ?? 'No style'

/** The delete confirmation: generations keep their own copy, so nothing they show changes (ADR 0009, 0010). */
export function deleteBrandPrompt(
  name: string,
  count: number,
  collections = 0,
): { title: string; body: string } {
  const base = `${collections > 0 ? `Used by ${String(collections)} ${collections === 1 ? 'collection' : 'collections'}; new items in them will have no kit. ` : ''}It moves to the trash.`
  return {
    title: `Delete "${name}"?`,
    body:
      count > 0
        ? `${String(count)} ${count === 1 ? 'generation uses it' : 'generations use it'}. They keep their own copy and look the same. ${base}`
        : base,
  }
}

/** An @font-face rule that makes an uploaded font available under the kit's family name (preview only). */
export const fontFaceCss = (family: string, url: string): string =>
  `@font-face { font-family: "${family.replace(/["\\;{}]/g, '').trim()}"; src: url("${encodeURI(url)}"); }`

/** "Updated Dec 01, 2026" for the kit card footer; an unreadable date gives an empty string. */
export function updatedLabel(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const text = d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
  return `Updated ${text}`
}

/** "Last change Dec 10, 2026" for a draft card; an unreadable date gives an empty string. */
export function lastChangeLabel(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const text = d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
  return `Last change ${text}`
}
