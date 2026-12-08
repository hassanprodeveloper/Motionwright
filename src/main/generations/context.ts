import { MAX_PDF_PAGES, MAX_SLIDES } from '@shared/canvas'
import type { Canvas } from '@shared/canvas'
import type { Generation, GenerationSettings } from '@shared/generation'
import type { Version } from '@shared/version'

const CAP = 6000

const UNIT = { slider: 'slide', pdf: 'page' } as const

/** The canvas, per slide or per page for multi-file kinds (spec 009). */
function canvasLine(kind: Generation['kind'], c: Canvas): string {
  const per = kind === 'slider' || kind === 'pdf' ? ` per ${UNIT[kind]}` : ''
  return `Canvas: ${c.width}x${c.height}${per}`
}

/** What the output is and the most files it may have, for kinds that are not video. */
function limitLine(kind: Generation['kind']): string[] {
  if (kind === 'image') return ['Output: one PNG at the canvas size']
  if (kind === 'slider') return [`Limit: at most ${MAX_SLIDES} slides`]
  if (kind === 'pdf') return [`Limit: at most ${MAX_PDF_PAGES} pages`]
  return []
}

type Input = {
  generation: Pick<Generation, 'title' | 'kind' | 'destination'>
  settings: GenerationSettings
  brief: string
  decisions: readonly string[]
  feedback: readonly string[]
  canvas?: Canvas
  /** Newest first; the first one is current. */
  versions?: readonly Pick<Version, 'id' | 'stage' | 'request'>[]
  /** The current composition's files, only when the agent session may not remember them. */
  composition?: string
  /** Guidance text of the selected style pack (spec 007). Absent when there is no style. */
  styleGuide?: string
  /** Display names of the chosen voice and music (spec 008). */
  audioNames?: { voice?: string; music?: string }
  /** The generation's own brand kit as text (spec 010). Absent when it has none. */
  brand?: string
  /** The voices and music the user can pick right now, as text; video generations only. */
  audioChoices?: string
  /** Whether research may run now: the app switch and this generation's switch (spec 011). Defaults to the generation's. */
  researchOn?: boolean
  /** The last search texts of this generation, newest first, so the agent does not repeat them. */
  recentQueries?: readonly string[]
}

/** Compact summary of the state files, built by code and sent on every turn so the agent never forgets feedback. */
export function buildContext(input: Input): string {
  const { generation, settings, brief, decisions, canvas, versions = [] } = input
  const head = [
    `Generation: ${generation.title}`,
    `Kind: ${settings.kind} (locked)`,
    `Destination: ${settings.destination} (locked)`,
    ...(canvas ? [canvasLine(generation.kind, canvas)] : []),
    ...limitLine(generation.kind),
    ...(versions.length
      ? [
          'Versions (newest first; edits always continue from the current one):',
          ...versions.map((v, i) => {
            const stage = v.stage === 'final' ? 'final' : 'draft, not approved yet'
            return `- ${v.id} (${i === 0 ? `current, ${stage}` : stage})${v.request ? `: ${v.request}` : ''}`
          }),
        ]
      : []),
    ...(settings.description ? [`Description: ${settings.description}`] : []),
    ...(input.brand ? [input.brand] : []),
    `Research: ${(input.researchOn ?? settings.research) ? 'on' : 'off'}`,
    ...(input.recentQueries?.length
      ? [`Earlier searches (do not repeat): ${input.recentQueries.join('; ')}`]
      : []),
    ...(settings.style ? [`Style: ${settings.style}`] : []),
    ...(settings.style && input.styleGuide ? ['Style guide:', input.styleGuide] : []),
    ...(settings.voice
      ? [
          `Voice: ${input.audioNames?.voice ? `${input.audioNames.voice} (${settings.voice})` : settings.voice}`,
        ]
      : []),
    ...(settings.voice ? [`Captions: ${settings.captions ? 'on' : 'off'}`] : []),
    ...(settings.music
      ? [
          `Music: ${input.audioNames?.music ? `${input.audioNames.music} (${settings.music})` : settings.music}`,
        ]
      : []),
    ...(input.audioChoices ? [input.audioChoices] : []),
    ...(brief.trim() ? ['Brief:', brief.trim()] : []),
    ...(decisions.length ? ['Decisions:', ...decisions.map((d) => `- ${d}`)] : []),
  ].join('\n')
  const budget = CAP - head.length - 'User feedback (newest last):\n'.length
  const kept: string[] = []
  let used = 0
  for (const f of [...input.feedback].reverse()) {
    const line = `- ${f}`
    if (used + line.length + 1 > budget) break
    kept.unshift(line)
    used += line.length + 1
  }
  const withFeedback = kept.length
    ? `${head}\nUser feedback (newest last):\n${kept.join('\n')}`
    : head
  return input.composition
    ? `${withFeedback}\nCurrent composition files:\n${input.composition}`
    : withFeedback
}
