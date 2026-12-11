import { describe, expect, it } from 'vitest'
import { draftKit } from '../../../verify/testing/fixtures'
import { BrandApplyInput, BrandCreateInput, BrandUpdateInput } from './inputs'

describe('AC-6 brand-kit input schemas', () => {
  it('brand_create is a strict kit draft that applies by default', () => {
    expect(BrandCreateInput.parse(draftKit()).apply).toBe(true)
    expect(BrandCreateInput.safeParse({ ...draftKit(), colours: [] }).success).toBe(false)
  })
  it('brand_update takes an id and a partial patch', () => {
    const id = '6f2feee9-84db-43e0-a597-1c2f42e5b0b8'
    expect(BrandUpdateInput.parse({ id, patch: { tone: 'calm' } }).patch).toEqual({ tone: 'calm' })
    expect(BrandUpdateInput.safeParse({ id: 'acme', patch: {} }).success).toBe(false)
  })
  it('brand_apply takes an id or null', () => {
    expect(BrandApplyInput.parse({ id: null }).id).toBeNull()
    expect(BrandApplyInput.safeParse({}).success).toBe(false)
  })
})
