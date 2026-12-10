import type { Element } from '@shared/elements'
import type { ElementView } from '@shared/assets/library'

let n = 0

/** A valid element for renderer tests; ids and dates rise with each call. */
export function elementOf(name: string, over: Partial<ElementView> = {}): ElementView {
  n += 1
  const id = `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
  const base: Element = {
    id,
    kind: 'image',
    name,
    file: `library/image/${id}/f.png`,
    source: 'upload',
    tags: [],
    createdAt: new Date(Date.UTC(2026, 11, 1, 0, n)).toISOString(),
  }
  return { ...base, url: `app-media://element/${id}/f.png`, bytes: 1024, ...over }
}
