import type { MessageBlock } from '@shared/blocks'
import { BrandKitInput, HexColor } from '@shared/brand'

/** Id prefix of the "no kit" form; every ask has its own id after the prefix. */
export const BRAND_BASICS_ID = 'brand-basics'

/** The short form the app draws when a generation has no brand kit (ADR 0011). It costs no model tokens. */
export const brandBasicsForm = (id: string): MessageBlock => ({
  type: 'form',
  id,
  title: 'Your brand basics',
  submitLabel: 'Use these',
  isSubmitted: false,
  fields: [
    { kind: 'text', name: 'primary', label: 'Main colour', placeholder: '#1a2b3c' },
    { kind: 'text', name: 'accent', label: 'Accent colour', placeholder: '#ff5500' },
    { kind: 'text', name: 'headingFont', label: 'Heading font', placeholder: 'Inter' },
    { kind: 'text', name: 'bodyFont', label: 'Body font', placeholder: 'Georgia' },
    { kind: 'text', name: 'tone', label: 'Tone of voice', placeholder: 'Warm and direct' },
    { kind: 'toggle', name: 'save', label: 'Save as a brand kit' },
    { kind: 'text', name: 'kitName', label: 'Kit name (when saving)' },
  ],
})

type Values = Record<string, string | boolean>
export type Basics =
  { ok: true; input: BrandKitInput; save: boolean } | { ok: false; error: string }

const text = (v: Values, k: string): string => (typeof v[k] === 'string' ? v[k].trim() : '')

/** Checks the answers and builds a kit from them. Errors are plain sentences for the form, never exceptions. */
export function brandFromBasics(v: Values): Basics {
  const save = v['save'] === true
  for (const [key, label] of [
    ['primary', 'main colour'],
    ['accent', 'accent colour'],
  ] as const)
    if (!HexColor.safeParse(text(v, key)).success)
      return { ok: false, error: `The ${label} must look like #rrggbb.` }
  if (save && !text(v, 'kitName'))
    return { ok: false, error: 'Give the kit a name, or turn off saving.' }
  const parsed = BrandKitInput.safeParse({
    name: save ? text(v, 'kitName') : 'My brand',
    colors: {
      primary: text(v, 'primary'),
      secondary: text(v, 'accent'),
      accent: text(v, 'accent'),
      background: '#ffffff',
      text: '#111111',
    },
    fonts: {
      heading: { family: text(v, 'headingFont') || 'sans-serif' },
      body: { family: text(v, 'bodyFont') || 'sans-serif' },
    },
    style: null,
    voice: null,
    tone: text(v, 'tone'),
  })
  return parsed.success
    ? { ok: true, input: parsed.data, save }
    : { ok: false, error: 'Some answers are too long. Shorten the tone or the names.' }
}
