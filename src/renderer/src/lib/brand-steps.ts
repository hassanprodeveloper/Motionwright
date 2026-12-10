import { HexColor } from '@shared/brand'
import { colorFields } from './brand-view'
import type { KitDraft } from './brand-view'

export type BrandStep = { label: string; description: string }

/** The editor's steps, in order: what each is for in one sentence. */
export const BRAND_STEPS: readonly BrandStep[] = [
  { label: 'Basics', description: 'Name the kit and pick the motion style.' },
  { label: 'Colours', description: 'The five colours your videos and posts are drawn with.' },
  { label: 'Fonts', description: 'The heading and body fonts, by name.' },
  { label: 'Voice and tone', description: 'How narration sounds and how the text is written.' },
  { label: 'Logo and files', description: 'Upload the logo and any font files.' },
]

/** True for each step that holds a value Save would refuse, so the rail can mark it. */
export function stepHasProblem(d: KitDraft): boolean[] {
  const name = d.name.trim()
  return [
    name.length === 0 || name.length > 60,
    colorFields.some(({ key }) => !HexColor.safeParse(d[key]).success),
    d.headingFamily.trim().length === 0 || d.bodyFamily.trim().length === 0,
    d.tone.length > 200,
    false,
  ]
}
