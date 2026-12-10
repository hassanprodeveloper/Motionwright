import { draftProblems } from '@shared/brand-session'
import type { BrandDraft, Candidate, DraftSource } from '@shared/brand-session'
import type { ChatEvent } from '@shared/chat'
import { emptyDraft } from './brand-view'
import type { KitDraft } from './brand-view'

const MAX_SIDE = 512

/** Size of a logo drawn on the canvas: the long side at most 512 px, never enlarged, never zero. */
export function fitSize(width: number, height: number): { width: number; height: number } {
  if (width <= 0 || height <= 0) return { width: MAX_SIDE, height: MAX_SIDE }
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height))
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

const COLOUR_LABELS: Partial<Record<DraftSource, string>> = {
  logo: 'From your logo',
  site: 'From the site',
  user: 'Typed by you',
  neutral: 'White, black or grey',
}
const TEXT_LABELS: Partial<Record<DraftSource, string>> = {
  user: 'Typed by you',
  site: 'From the site',
  description: 'From your description',
  model: 'Suggested',
}

/** The badge text for one draft field (`name`, `tone`, `style`, `colors.<role>`, `fonts.<role>`). */
export function sourceLabel(
  field: string,
  source: DraftSource | undefined,
  hasFile = false,
): string {
  if (!source) return ''
  if (hasFile && field.startsWith('fonts.')) return 'Your file'
  if (field.startsWith('colors.')) return COLOUR_LABELS[source] ?? ''
  if (field.startsWith('fonts.')) {
    if (source === 'site') return 'Found on site'
    if (source === 'user') return 'Typed by you'
    return 'Suggested: it must be installed on your computer, or upload the font file'
  }
  return TEXT_LABELS[source] ?? ''
}

export const candidateLabel = (c: Candidate): string =>
  c.kind === 'designed'
    ? (c.label ?? 'Designed by Claude')
    : c.host
      ? `From ${c.host}`
      : 'Your upload'

/** Save is disabled with the first plain reason while the draft is incomplete (the same rule main applies). */
export function saveState(d: BrandDraft): { isDisabled: boolean; reason?: string } {
  const reason = draftProblems(d)[0]
  return reason ? { isDisabled: true, reason } : { isDisabled: false }
}

/** The draft in the shape the slice 10 live preview card draws; gaps use the editor's defaults. */
export function previewDraft(d: BrandDraft): KitDraft {
  const base = emptyDraft()
  return {
    ...base,
    name: d.name ?? '',
    primary: d.colors.primary ?? base.primary,
    secondary: d.colors.secondary ?? base.secondary,
    accent: d.colors.accent ?? base.accent,
    background: d.colors.background ?? base.background,
    text: d.colors.text ?? base.text,
    headingFamily: d.fonts.heading ?? base.headingFamily,
    bodyFamily: d.fonts.body ?? base.bodyFamily,
    tone: d.tone ?? '',
  }
}

/** The panel reloads when its session's chat changed or a turn ended (a tool may have changed the draft). */
export function shouldReload(event: ChatEvent, id: string): boolean {
  if (event.generationId !== id) return false
  return event.type !== 'status' || event.status === 'idle'
}
