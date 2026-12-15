import type { BrandKit, BrandKitSummary, PaletteRole } from '@shared/brand-kit'

/** View models for the read-only brand kit viewer (spec 051). Pure, so tests need no DOM. */
export type SwatchView = { hex: string; label: string }

export type FontView = { family: string; weights: string }

export type KitCardView = {
  id: string
  name: string
  /** "Version 3 · updated 11 Dec 2026"; a draft says "Draft · updated ...". */
  meta: string
  swatch: SwatchView[]
  /** A kit still being made in a chat (spec 057): shown with a Draft badge. */
  draft: boolean
  /** The chat that makes a draft; its card opens it. */
  sessionId: string | null
}

export type KitDetailView = KitCardView & {
  palette: (SwatchView & { role: PaletteRole })[]
  /** "Heading: Poppins 700 · Body: Inter 400, 700" */
  fonts: string
  /** Heading and body font as the specimen cards show them: family plus "500 · 600 · 700". */
  headingFont: FontView
  bodyFont: FontView
  tone: string | null
  /** The tone split at commas and semicolons into short tags; empty without a tone. */
  toneTags: string[]
  /** "Preset voice af_heart at 1.1x" or "Library voice"; null without one. */
  voice: string | null
  hasLogo: boolean
  dos: string[]
  donts: string[]
}

const day = (iso: string, locale?: string): string =>
  new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(iso))

const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)

/** Card for the list; labels are the hex values. `locale` is passed so tests are stable. */
export function kitCardView(kit: BrandKitSummary, locale?: string): KitCardView {
  return {
    id: kit.id,
    name: kit.name,
    meta: `${kit.status === 'draft' ? 'Draft' : `Version ${String(kit.version)}`} · updated ${day(kit.updatedAt, locale)}`,
    swatch: kit.swatch.map((hex) => ({ hex, label: hex })),
    draft: kit.status === 'draft',
    sessionId: kit.sessionId ?? null,
  }
}

const fontView = (f: BrandKit['fonts']['heading']): FontView => ({
  family: f.family,
  weights: f.weights.join(' · '),
})

function voiceLine(voice: BrandKit['voice']): string | null {
  if (!voice) return null
  if (voice.kind === 'element') return 'Library voice'
  return `Preset voice ${voice.id}${voice.speed ? ` at ${voice.speed}x` : ''}`
}

/** Detail: palette labelled "Primary · Ember" (role, then the brand's own name when set). */
export function kitDetailView(kit: BrandKit, locale?: string): KitDetailView {
  const font = (f: BrandKit['fonts']['heading']): string => `${f.family} ${f.weights.join(', ')}`
  const card = kitCardView(
    {
      id: kit.id,
      status: 'saved',
      name: kit.name,
      version: kit.version,
      updatedAt: kit.updatedAt,
      swatch: kit.palette.slice(0, 5).map((c) => c.hex),
    },
    locale,
  )
  return {
    ...card,
    palette: kit.palette.map((c) => ({
      role: c.role,
      hex: c.hex,
      label: c.name ? `${capital(c.role)} · ${c.name}` : capital(c.role),
    })),
    fonts: `Heading: ${font(kit.fonts.heading)} · Body: ${font(kit.fonts.body)}`,
    headingFont: fontView(kit.fonts.heading),
    bodyFont: fontView(kit.fonts.body),
    tone: kit.tone.trim() ? kit.tone : null,
    toneTags: kit.tone
      .split(/[,;]/)
      .map((t) => t.trim())
      .filter(Boolean),
    voice: voiceLine(kit.voice),
    hasLogo: kit.logo !== undefined,
    dos: kit.rules.do,
    donts: kit.rules.dont,
  }
}

/** The message a new chat starts with when the user picks "Edit in chat" (W4 opens the session). */
export const editInChatPrompt = (kit: Pick<BrandKit, 'id' | 'name'>): string =>
  `I want to change my brand kit "${kit.name}" (id ${kit.id}). Ask me what to change, then update it with brand_update.`
