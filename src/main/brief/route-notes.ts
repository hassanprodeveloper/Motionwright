import { MAX_COLORS, MAX_TYPE_ROLES } from '@shared/design-brief'
import type { BriefTypography } from '@shared/design-brief'
import { colorsFromNote, fontsFromNote } from './note-tokens'

export type Routed = {
  layout: string[]
  tone: string[]
  dos: string[]
  donts: string[]
  other: string[]
  colors: Record<string, string>
  typography: Record<string, BriefTypography>
  pace?: 'slow' | 'medium' | 'fast'
}

/**
 * A design note starting with `key:` goes to that part of the brief; the rest is the overview. `colors:` and
 * `fonts:` notes (what applying a brief seeds, and what the agent may note) become tokens when they hold values.
 */
export function routeNotes(notes: readonly string[]): Routed {
  const r: Routed = {
    layout: [],
    tone: [],
    dos: [],
    donts: [],
    other: [],
    colors: {},
    typography: {},
  }
  for (const note of notes) {
    const m = /^(pace|layout|tone|do|don'?t|colou?rs?|fonts?)\s*:\s*(.+)$/i.exec(note)
    const key = m?.[1]?.toLowerCase().replace("'", '')
    const text = m?.[2] ?? note
    if (key === 'pace') {
      const word = /^(slow|medium|fast)\b/i.exec(text)?.[1]?.toLowerCase()
      if (word) r.pace = word as 'slow' | 'medium' | 'fast'
    } else if (key === 'layout') r.layout.push(text)
    else if (key === 'tone') r.tone.push(text)
    else if (key === 'do') r.dos.push(text)
    else if (key === 'dont') r.donts.push(text)
    else if (key?.startsWith('colo') || key?.startsWith('font')) {
      const isColor = key.startsWith('colo')
      const found = isColor ? colorsFromNote(text) : fontsFromNote(text)
      if (Object.keys(found).length === 0) r.other.push(note)
      else if (isColor) Object.assign(r.colors, found)
      else Object.assign(r.typography, found)
    } else r.other.push(text)
  }
  r.colors = Object.fromEntries(Object.entries(r.colors).slice(0, MAX_COLORS))
  r.typography = Object.fromEntries(Object.entries(r.typography).slice(0, MAX_TYPE_ROLES))
  return r
}
