import { DESTINATIONS } from '@shared/generation'
import type { DestinationId, Kind } from '@shared/generation'
import { presetOf } from '@shared/presets'
import { summaryLines } from './preset-view'
import { kindLabel } from './start-view'

const KINDS: Kind[] = ['video', 'image', 'slider', 'pdf']

/** The kind toggle on the Home landing (the template's category toggle). */
export const kindToggles = (): { kind: Kind; label: string }[] =>
  KINDS.map((kind) => ({ kind, label: kind === 'slider' ? 'Carousel' : kindLabel(kind) }))

/** Destination cards for one kind (the template's suggestion cards). */
export function destinationCards(
  kind: Kind,
): { id: DestinationId; label: string; detail: string }[] {
  return DESTINATIONS.filter((d) => d.kind === kind).map((d) => ({
    id: d.id,
    label: d.label,
    detail: [summaryLines(presetOf(d.id))[0], summaryLines(presetOf(d.id))[1]]
      .filter((line) => line && !line.includes('app default'))
      .join(' · '),
  }))
}

/** What "send" does on the landing: no destination, no start (it cannot be changed later). */
export function startPlan(
  destination: DestinationId | null,
  text: string,
): { destination: DestinationId; message: string | undefined } | null {
  if (!destination) return null
  return { destination, message: text.trim() || undefined }
}
