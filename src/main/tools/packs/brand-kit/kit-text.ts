import type { BrandKit, BrandKitSummary, PaletteColor, PaletteRole } from '@shared/brand-kit'

const SWATCH_ROLES: readonly PaletteRole[] = [
  'primary',
  'secondary',
  'accent',
  'background',
  'text',
]

/** Hexes in role order primary, secondary, accent, background, text, at most 5. */
export function swatchOf(palette: readonly PaletteColor[]): string[] {
  return SWATCH_ROLES.flatMap((role) => {
    const c = palette.find((p) => p.role === role)
    return c ? [c.hex] : []
  }).slice(0, 5)
}

/** Swatch for a summary: palette hexes in role order primary, secondary, accent, background, text, at most 5. */
export function kitSummary(kit: BrandKit): BrandKitSummary {
  return {
    id: kit.id,
    status: 'saved',
    name: kit.name,
    version: kit.version,
    updatedAt: kit.updatedAt,
    swatch: swatchOf(kit.palette),
  }
}

const font = (f: BrandKit['fonts']['heading']): string => `${f.family} (${f.weights.join(', ')})`

/** Compact text the agent reads (brand_get, bearings): name, version, palette roles, fonts, tone, voice, rules. */
export function kitText(kit: BrandKit): string {
  const palette = kit.palette
    .map((c) => `${c.role} ${c.hex}${c.name ? ` "${c.name}"` : ''}`)
    .join(', ')
  const voice = !kit.voice
    ? undefined
    : kit.voice.kind === 'preset'
      ? `preset ${kit.voice.id}${kit.voice.speed ? ` at ${kit.voice.speed}x` : ''}`
      : `library voice ${kit.voice.ref.id}`
  const lines = [
    `Brand kit "${kit.name}" (id ${kit.id}, v${kit.version})`,
    `Palette: ${palette}. Use only these colours plus black and white.`,
    `Fonts: headings ${font(kit.fonts.heading)}; body ${font(kit.fonts.body)}.`,
    kit.logo ? `Logo: library element ${kit.logo.id}.` : undefined,
    kit.tone ? `Tone: ${kit.tone}.` : undefined,
    voice ? `Voice: ${voice}.` : undefined,
    kit.rules.do.length ? `Do: ${kit.rules.do.join('; ')}.` : undefined,
    kit.rules.dont.length ? `Don't: ${kit.rules.dont.join('; ')}.` : undefined,
  ]
  return lines.filter((l): l is string => l !== undefined).join('\n')
}
