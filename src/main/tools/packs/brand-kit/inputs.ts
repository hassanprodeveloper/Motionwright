import { z } from 'zod'
import { BrandKitDraft, BrandKitPatch } from '@shared/brand-kit'

export const BrandCreateInput = BrandKitDraft.extend({
  apply: z.boolean().default(true).describe('Make it the session brand kit right away.'),
})
export type BrandCreateInput = z.infer<typeof BrandCreateInput>

export const BrandUpdateInput = z.strictObject({
  id: z.uuid(),
  patch: BrandKitPatch,
  /** What changed, in a few words; becomes the version note. */
  note: z.string().trim().max(200).optional(),
})
export type BrandUpdateInput = z.infer<typeof BrandUpdateInput>

export const BrandGetInput = z.strictObject({
  id: z.uuid().optional().describe('Leave out for the kit applied to this session.'),
})
export const BrandListInput = z.strictObject({
  query: z.string().trim().max(60).optional().describe('Filter by name.'),
})
export const BrandApplyInput = z.strictObject({
  id: z.uuid().nullable().describe('The kit to use in this session; null removes the kit.'),
})
