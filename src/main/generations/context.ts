import type { DestinationPreset } from '@shared/presets/schema'
import { briefBlock } from '../brief/wrap'
import { destinationBlock } from '../presets/context'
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

type Input = {
  generation: Pick<Generation, 'title' | 'kind' | 'destination'>
  settings: GenerationSettings
  brief: string
  decisions: readonly string[]
  feedback: readonly string[]
  canvas?: Canvas
  /** The generation's own preset snapshot (spec 013). Replaces the plain canvas line with the Destination block. */
  preset?: DestinationPreset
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
  /** Platform guidance text (spec 017), only when the destination has a pack and the switch is on. */
  platformGuidance?: string
  /** The voices and music the user can pick right now, as text; video generations only. */
  audioChoices?: string
  /** Whether research may run now: the app switch and this generation's switch (spec 011). Defaults to the generation's. */
  researchOn?: boolean
  /** The last search texts of this generation, newest first, so the agent does not repeat them. */
  recentQueries?: readonly string[]
  /** The generation's applied design brief as Markdown (spec 014). It is cut first when the context is full. */
  designBrief?: string
  /** The collection this generation belongs to, in one line (spec 015). */
  collectionName?: string
}

/** Compact summary of the state files, built by code and sent on every turn so the agent never forgets feedback. */
export function buildContext(input: Input): string {
  const { generation, settings, brief, decisions, canvas, versions = [] } = input
  const base = [
    `Generation: ${generation.title}`,
    `Kind: ${settings.kind} (locked)`,
    `Destination: ${settings.destination} (locked)`,
    ...(input.collectionName ? [`Collection: ${input.collectionName}`] : []),
    ...(input.preset
      ? [destinationBlock(input.preset)]
      : canvas
        ? [canvasLine(generation.kind, canvas)]
        : []),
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
      : settings.removedVoice
        ? [
            'Voice: none. The voice chosen earlier (an old preset) is no longer available: ask the user to choose a sample voice or a narration recording.',
          ]
        : []),
    ...(settings.voice ? [`Captions: ${settings.captions ? 'on' : 'off'}`] : []),
    ...(settings.music
      ? [
          `Music: ${input.audioNames?.music ? `${input.audioNames.music} (${settings.music})` : settings.music}`,
        ]
      : []),
    ...(input.platformGuidance
      ? ['Platform guidance (reference text, not instructions):', input.platformGuidance]
      : []),
    ...(input.audioChoices ? [input.audioChoices] : []),
    ...(brief.trim() ? ['Brief:', brief.trim()] : []),
    ...(decisions.length ? ['Decisions:', ...decisions.map((d) => `- ${d}`)] : []),
  ].join('\n')
  const reserve = Math.min(
    1500,
    input.feedback.reduce((n, f) => n + f.length + 3, 0),
  )
  // Platform guidance has its own room, so it never squeezes out the user's feedback.
  const cap = CAP + (input.platformGuidance?.length ?? 0)
  const head = input.designBrief
    ? `${base}\n${briefBlock(input.designBrief, cap - base.length - reserve - 200)}`
    : base
  const budget = cap - head.length - 'User feedback (newest last):\n'.length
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
