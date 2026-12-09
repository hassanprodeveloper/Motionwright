import type { BrandKit } from '@shared/brand'
import { BRIEF_VERSION } from '@shared/design-brief'
import type { DesignBrief } from '@shared/design-brief'
import type { Generation, GenerationSettings } from '@shared/generation'
import type { DestinationPreset } from '@shared/presets/schema'
import { renderBrief } from './render'

/** Everything the brief is made from: saved state only, no model call (ADR 0014). */
export type BriefState = {
  generation: Pick<Generation, 'title' | 'kind' | 'destination'>
  settings: GenerationSettings
  /** The generation's own brand kit copy, when it has one. */
  kit?: BrandKit
  preset: DestinationPreset
  /** Lines of `design-notes.md`. */
  notes: readonly string[]
  appVersion: string
  /** `YYYY-MM-DD`; the only date in the brief. */
  now: string
}

const orientation = (w: number, h: number): string =>
  w === h ? 'square' : w > h ? 'landscape' : 'portrait'

/** A design note starting with `key:` goes to that part of the brief; the rest is the overview. */
function routeNotes(notes: readonly string[]) {
  const routed = {
    layout: [] as string[],
    tone: [] as string[],
    dos: [] as string[],
    donts: [] as string[],
    other: [] as string[],
  }
  let pace: 'slow' | 'medium' | 'fast' | undefined
  for (const note of notes) {
    const m = /^(pace|layout|tone|do|don'?t)\s*:\s*(.+)$/i.exec(note)
    const key = m?.[1]?.toLowerCase().replace("'", '')
    const text = m?.[2] ?? note
    if (key === 'pace') {
      const word = /^(slow|medium|fast)\b/i.exec(text)?.[1]?.toLowerCase()
      if (word) pace = word as 'slow' | 'medium' | 'fast'
    } else if (key === 'layout') routed.layout.push(text)
    else if (key === 'tone') routed.tone.push(text)
    else if (key === 'do') routed.dos.push(text)
    else if (key === 'dont') routed.donts.push(text)
    else routed.other.push(text)
  }
  return { ...routed, pace }
}

/** The structured brief, built by code from the generation's saved state. Missing parts are left out. */
export function buildBrief(s: BriefState): DesignBrief {
  const { kit, settings, preset } = s
  const n = routeNotes(s.notes)
  const { width, height } = preset.canvas
  const shape = `Made for ${preset.label}: ${width}x${height}, ${preset.ratio}, ${orientation(width, height)}.`
  const voice = settings.voice
    ? { id: settings.voice, speed: kit?.voice?.id === settings.voice ? kit.voice.speed : 1 }
    : null
  return {
    version: BRIEF_VERSION,
    name: s.generation.title.slice(0, 80),
    colors: kit
      ? {
          primary: kit.colors.primary.toLowerCase(),
          secondary: kit.colors.secondary.toLowerCase(),
          accent: kit.colors.accent.toLowerCase(),
          background: kit.colors.background.toLowerCase(),
          text: kit.colors.text.toLowerCase(),
        }
      : {},
    typography: kit
      ? { heading: { family: kit.fonts.heading.family }, body: { family: kit.fonts.body.family } }
      : {},
    motion: n.pace ? { pace: n.pace } : {},
    layout: [shape, ...n.layout].join(' ').slice(0, 400),
    audio: { voice, music: settings.music, captions: settings.captions },
    style: settings.style,
    source: {
      kind: s.generation.kind,
      destination: s.generation.destination,
      brandKit: kit?.name ?? null,
      appVersion: s.appVersion,
      created: s.now,
    },
    notes: {
      overview: n.other.join(' ').slice(0, 600),
      tone: [kit?.tone ?? '', ...n.tone].filter(Boolean).join('; ').slice(0, 300),
      dos: n.dos.slice(0, 8).map((d) => d.slice(0, 200)),
      donts: n.donts.slice(0, 8).map((d) => d.slice(0, 200)),
      other: '',
    },
  }
}

export const briefMarkdown = (s: BriefState): string => renderBrief(buildBrief(s))
