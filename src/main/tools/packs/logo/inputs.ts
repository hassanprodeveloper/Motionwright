import { z } from 'zod'
import { HexColor } from '@shared/brand-kit'
import { VersionId } from '@shared/outputs'
import { WorkName } from '../../../verify/workspace'

export const MAX_SVG_CHARS = 100_000

export const SvgSource = z
  .string()
  .trim()
  .min(20)
  .max(MAX_SVG_CHARS)
  .refine((s) => /^(<\?xml[^>]*>\s*)?<svg[\s>]/i.test(s), 'Send one complete <svg> document.')

export const LogoConcept = z.strictObject({
  title: z.string().trim().min(1).max(60).describe('For example "Lettermark M in a circle".'),
  svg: SvgSource,
  rationale: z.string().trim().max(300).default(''),
})
export type LogoConcept = z.infer<typeof LogoConcept>

export const LogoCreateInput = z.strictObject({
  name: WorkName.describe('Logo work folder, e.g. acme-logo.'),
  brandName: z.string().trim().min(1).max(60),
  concepts: z.array(LogoConcept).min(2).max(6),
})
export type LogoCreateInput = z.infer<typeof LogoCreateInput>

export const LogoRefineInput = z.strictObject({
  name: WorkName,
  title: z.string().trim().min(1).max(80),
  svg: SvgSource,
  basedOn: z.number().int().min(1).max(6).optional().describe('The concept number this refines.'),
  outputId: z.uuid().optional().describe('Add a version to this logo output.'),
  note: z.string().trim().max(200).optional(),
})
export type LogoRefineInput = z.infer<typeof LogoRefineInput>

export const LOGO_SIZES = { min: 16, max: 4096 } as const
export const DEFAULT_LOGO_SIZES = [64, 256, 512, 1024]

export const LogoExportInput = z.strictObject({
  outputId: z.uuid(),
  versionId: VersionId.optional(),
  sizes: z
    .array(z.number().int().min(LOGO_SIZES.min).max(LOGO_SIZES.max))
    .min(1)
    .max(10)
    .refine((s) => new Set(s).size === s.length, 'Each size once.')
    .default(DEFAULT_LOGO_SIZES),
  background: z.union([z.literal('transparent'), HexColor]).default('transparent'),
})
export type LogoExportInput = z.infer<typeof LogoExportInput>

export const LogoVerifyInput = z.strictObject({
  outputId: z.uuid(),
  versionId: VersionId.optional(),
})

/** Job payload of `logo.export` (version resolved at enqueue time, so a later refine does not change it). */
export const LogoExportPayload = z.strictObject({
  sessionId: z.uuid(),
  outputId: z.uuid(),
  versionId: VersionId,
  sizes: z.array(z.number().int().min(LOGO_SIZES.min).max(LOGO_SIZES.max)).min(1).max(10),
  background: z.union([z.literal('transparent'), HexColor]),
})
export type LogoExportPayload = z.infer<typeof LogoExportPayload>
