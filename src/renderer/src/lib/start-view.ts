import { DESTINATIONS, Kind } from '@shared/generation'

const KIND_LABELS: Record<Kind, string> = {
  video: 'Video',
  image: 'Image',
  slider: 'Slider',
  pdf: 'PDF',
}
export const kindLabel = (kind: Kind): string => KIND_LABELS[kind]

/** Destinations grouped by kind, in the shape the Astryx Selector takes. */
/** Pass a kind to list only that group (the Home tiles preselect one). */
export function destinationSections(only?: Kind) {
  return Kind.options
    .filter((kind) => !only || kind === only)
    .map((kind) => ({
      type: 'section' as const,
      title: kindLabel(kind),
      options: DESTINATIONS.filter((d) => d.kind === kind).map((d) => ({
        value: d.id,
        label: d.label,
      })),
    }))
}
