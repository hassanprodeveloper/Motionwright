import { join } from 'node:path'
import type { BrandKit } from '@shared/brand-kit'
import type { ToolOutcome } from '@shared/tools/manifest'
import type { VerifyFinding } from '@shared/verify'
import type { ToolContext } from '../../types'
import { checkBrand } from '../../../verify/checks/brand'
import { checkSvg } from '../../../verify/checks/svg'
import { sortFindings } from '../../../verify/report'
import { sessionKit } from '../../../verify/session-kit'
import { workDir, writeWorkFiles } from '../../../verify/workspace'
import type { LogoCreateInput, LogoRefineInput } from './inputs'

const findingsOf = (svg: string, file: string, kit: BrandKit | undefined): VerifyFinding[] =>
  sortFindings([...checkSvg(svg, file), ...(kit ? checkBrand([{ file, text: svg }], kit) : [])])

const lines = (label: string, f: readonly VerifyFinding[]): string[] =>
  f.length
    ? [
        `${label}:`,
        ...f.slice(0, 5).map((x) => `- [${x.code}] ${x.message}${x.fix ? ` → ${x.fix}` : ''}`),
      ]
    : [`${label}: no problems found.`]

const unsafeError = (label: string, f: readonly VerifyFinding[]): ToolOutcome => ({
  status: 'error',
  error: `${label} has unsafe SVG content: ${f.map((x) => x.message).join(' ')}`.slice(0, 2000),
  fix: 'Logos are static shapes: remove scripts, event handlers, foreignObject, <image> and external links, then send the call again.',
})

const writeError = (error: string): ToolOutcome => ({
  status: 'error',
  error,
  fix: 'Send complete SVG documents only.',
})

/** logo_create: every concept checked first (any unsafe one refuses the call), then one concepts output. */
export async function logoCreate(input: LogoCreateInput, ctx: ToolContext): Promise<ToolOutcome> {
  const kit = await sessionKit(ctx)
  const checked = input.concepts.map((c, i) => {
    const file = `concepts/${String(i + 1).padStart(2, '0')}.svg`
    return { c, file, findings: findingsOf(c.svg, file, kit) }
  })
  const bad = checked.find((x) => x.findings.some((f) => f.code === 'svg-unsafe'))
  if (bad)
    return unsafeError(
      `Concept "${bad.c.title}"`,
      bad.findings.filter((f) => f.code === 'svg-unsafe'),
    )
  const root = workDir(ctx.sessionDir, 'logo', input.name)
  const written = await writeWorkFiles(
    root,
    checked.map((x) => ({ path: x.file, content: x.c.svg })),
    ['.svg'],
  )
  if (!written.ok) return writeError(written.error)
  const source = checked.map((x) => `work/logo/${input.name}/${x.file}`)
  const output = await ctx.outputs.create({
    sessionId: ctx.session.id,
    kind: 'logo',
    title: `${input.brandName} logo concepts`.slice(0, 80),
    files: checked.map((x) => join(root, x.file)),
    meta: { note: `${checked.length} concepts`, source },
  })
  const summary = [
    `Saved ${checked.length} logo concepts for ${input.brandName} (output ${output.id}).`,
    ...checked.flatMap((x, i) => lines(`${i + 1}. ${x.c.title}`, x.findings)),
    'Show the concepts to the user; refine the chosen one with logo_refine.',
  ].join('\n')
  return {
    status: 'ok',
    summary: summary.slice(0, 2000),
    handles: [{ outputId: output.id, versionId: output.current }],
  }
}

/** logo_refine: checked (unsafe refuses), written as logo.svg, a new logo output or a version of `outputId`. */
export async function logoRefine(input: LogoRefineInput, ctx: ToolContext): Promise<ToolOutcome> {
  const findings = findingsOf(input.svg, 'logo.svg', await sessionKit(ctx))
  const unsafe = findings.filter((f) => f.code === 'svg-unsafe')
  if (unsafe.length) return unsafeError('The logo', unsafe)
  if (input.outputId) {
    const out = await ctx.outputs.get(ctx.session.id, input.outputId)
    if (out?.kind !== 'logo') {
      return {
        status: 'error',
        error: `${input.outputId} is not a logo output of this session.`,
        fix: 'Leave outputId out to make a new logo output.',
      }
    }
  }
  const root = workDir(ctx.sessionDir, 'logo', input.name)
  const written = await writeWorkFiles(root, [{ path: 'logo.svg', content: input.svg }], ['.svg'])
  if (!written.ok) return writeError(written.error)
  const note = input.note ?? (input.basedOn ? `Refined concept ${input.basedOn}` : undefined)
  const meta = { ...(note ? { note } : {}), source: [`work/logo/${input.name}/logo.svg`] }
  const files = [join(root, 'logo.svg')]
  const output = input.outputId
    ? await ctx.outputs.addVersion(
        { sessionId: ctx.session.id, outputId: input.outputId },
        files,
        meta,
      )
    : await ctx.outputs.create({
        sessionId: ctx.session.id,
        kind: 'logo',
        title: input.title,
        files,
        meta,
      })
  const summary = [
    `Saved "${input.title}" (${output.current}).`,
    ...lines('Checks', findings),
    'Next: logo_verify, then logo_export.',
  ].join('\n')
  return {
    status: 'ok',
    summary: summary.slice(0, 2000),
    handles: [{ outputId: output.id, versionId: output.current }],
  }
}
