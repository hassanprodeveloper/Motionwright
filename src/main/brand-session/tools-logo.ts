import { randomUUID } from 'node:crypto'
import type { MessageBlock } from '@shared/blocks'
import type { LogoConceptInput } from '@shared/brand-session'
import type { ToolResult } from '../agent/port'
import { checkLogoSvg, paletteOfDraft } from './logo-svg'
import type { BrandSessionStore } from './store'

const MAX_DESIGNED = 12
const fail = (error: string): ToolResult => ({ ok: false, error })

type Deps = {
  id: string
  store: Pick<BrandSessionStore, 'readDraft' | 'readSwatches' | 'candidates' | 'addCandidate'>
  add: (block: MessageBlock) => Promise<void>
}

/** Colours a logo may use: the draft palette and the colours read from the user's logo (code, not model). */
async function allowedColours({ id, store }: Deps): Promise<string[]> {
  const draft = await store.readDraft(id)
  const swatches = await store.readSwatches(id)
  return [...paletteOfDraft(draft.colors), ...swatches.map((s) => s.hex)]
}

const report = (c: { errors: string[]; warnings: string[] }): string =>
  [...c.errors.map((e) => `Error: ${e}`), ...c.warnings.map((w) => `Warning: ${w}`)].join('\n')

/** audit_logo (spec 048): the logo rules on one SVG, nothing stored. */
export async function auditLogo(d: Deps, svg: string): Promise<ToolResult> {
  const c = checkLogoSvg(svg, await allowedColours(d))
  if (c.errors.length) return fail(`Fix these, then check again:\n${report(c)}`)
  return {
    ok: true,
    message: c.warnings.length ? `No errors.\n${report(c)}` : 'No errors and no warnings.',
  }
}

const sizeOf = (svg: string): { width: number; height: number } => {
  const m = /viewBox\s*=\s*["']\s*[\d.-]+[\s,]+[\d.-]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(svg)
  return {
    width: Math.max(1, Math.round(Number(m?.[1] ?? 512))),
    height: Math.max(1, Math.round(Number(m?.[2] ?? 512))),
  }
}

/**
 * propose_logo (spec 048): every concept must pass the checks, or none is stored. Stored concepts become logo
 * candidates (the user picks one in the panel or on the card) and one `logo-concepts` block is shown in the chat.
 */
export async function proposeLogo(
  d: Deps,
  input: { concepts: LogoConceptInput[]; recommended?: string },
): Promise<ToolResult> {
  if ((await d.store.candidates(d.id)).filter((c) => c.kind === 'designed').length >= MAX_DESIGNED)
    return fail(
      'Enough concepts were made for this draft. Ask the user to pick one or to describe a change.',
    )
  const allowed = await allowedColours(d)
  const checks = input.concepts.map((c) => ({ c, check: checkLogoSvg(c.svg, allowed) }))
  const broken = checks.filter((x) => x.check.errors.length)
  if (broken.length)
    return fail(
      `Nothing was shown. Fix these concepts and call again:\n${broken.map((x) => `${x.c.label}:\n${report(x.check)}`).join('\n')}`,
    )
  const concepts = []
  for (const { c } of checks) {
    const stored = await d.store.addCandidate(d.id, {
      kind: 'designed',
      ext: 'svg',
      bytes: Buffer.from(c.svg),
      ...sizeOf(c.svg),
      label: c.label,
      idea: c.idea,
    })
    concepts.push({
      candidateId: stored.id,
      previewUrl: stored.previewUrl,
      label: c.label,
      idea: c.idea,
    })
  }
  const recommended = concepts.find((c) => c.label === input.recommended)?.label
  await d.add({
    type: 'logo-concepts',
    id: randomUUID(),
    concepts,
    ...(recommended ? { recommended } : {}),
  })
  return {
    ok: true,
    message:
      'The concepts are shown in the chat and in the draft panel. This is the checkpoint: now tell the user in one line each what the concepts are, say which one you recommend and why, and stop. Do not build anything else until the user picks one or asks for a change.',
  }
}
