import type { FontCheck, FontEntry } from '@shared/fonts'
import type { FontCandidate } from '@shared/fonts'

/** What `fonts:list` returns, as the picker holds it. */
export type FontChoices = { installed: string[]; catalogue: FontEntry[]; mine: FontCandidate[] }

export const NO_CHOICES: FontChoices = { installed: [], catalogue: [], mine: [] }

/** The last item of the list: opens the file picker (ttf, otf, woff2). */
export const ADD_FILE = 'add:file'

type Option = { value: string; label: string; description?: string }
type Section = { type: 'section'; title: string; options: Option[] }

const CATEGORY_TEXT: Record<FontEntry['category'], string> = {
  'sans-serif': 'Sans serif',
  serif: 'Serif',
  display: 'Display',
  handwriting: 'Handwriting',
  monospace: 'Monospace',
}

const same = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase()

/** Which group the chosen family is shown in, from its state; the value is `<group>:<family>`. */
function groupOf(family: string, check: FontCheck | undefined, c: FontChoices): string | undefined {
  if (check?.state === 'embedded')
    return check.origin === 'upload' || c.mine.some((m) => same(m.family, family))
      ? 'mine'
      : 'catalogue'
  if (c.installed.some((f) => same(f, family))) return 'installed'
  return undefined
}

/** The value of the selector for the draft's family (undefined when nothing is chosen). */
export function valueFor(
  family: string | undefined,
  check: FontCheck | undefined,
  c: FontChoices,
): string | undefined {
  if (!family) return undefined
  return `${groupOf(family, check, c) ?? 'current'}:${check?.family ?? family}`
}

/** The groups of the dropdown: installed, your fonts, catalogue, then "Add another font...". */
export function fontOptions(
  c: FontChoices,
  family: string | undefined,
  check: FontCheck | undefined,
): (Section | Option)[] {
  const value = valueFor(family, check, c)
  const out: (Section | Option)[] = []
  if (family && value?.startsWith('current:'))
    out.push({ value, label: family, description: 'Not available' })
  if (c.mine.length > 0)
    out.push({
      type: 'section',
      title: 'Your fonts',
      options: c.mine.map((m) => ({ value: `mine:${m.family}`, label: m.family })),
    })
  out.push({
    type: 'section',
    title: 'Installed on this computer',
    options: c.installed.map((f) => ({ value: `installed:${f}`, label: f })),
  })
  out.push({
    type: 'section',
    title: 'Catalogue',
    options: c.catalogue.map((e) => ({
      value: `catalogue:${e.family}`,
      label: e.family,
      description: `${CATEGORY_TEXT[e.category]}, ${e.licence}`,
    })),
  })
  out.push({ value: ADD_FILE, label: 'Add another font...' })
  return out
}

/** The family of a chosen value (`<group>:<family>`), or undefined for "Add another font...". */
export const familyOf = (value: string): string | undefined =>
  value === ADD_FILE ? undefined : value.slice(value.indexOf(':') + 1)

/** The badge of a field: what the user can rely on, in plain words. Undefined when nothing is chosen. */
export function fontBadge(check: FontCheck | undefined): string | undefined {
  if (!check) return undefined
  if (check.state === 'installed') return 'Installed'
  if (check.state === 'embedded')
    return check.origin === 'upload' ? 'Your file' : 'Included with the kit'
  return 'Not usable yet'
}
