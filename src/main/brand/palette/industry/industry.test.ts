import { describe, expect, it } from 'vitest'
import { IndustrySeedSchema, IndustryRowSchema } from './schema'
import { INDUSTRY_TABLE } from './table'
import { matchIndustry } from './match'

const HEX = /^#[0-9A-Fa-f]{6}$/

describe('industry table', () => {
  it('holds the whole upstream table', () => {
    expect(INDUSTRY_TABLE.length).toBe(194)
  })

  it('parses every row with valid hex and a reason', () => {
    for (const row of INDUSTRY_TABLE) {
      expect(IndustryRowSchema.safeParse(row).success, row.key).toBe(true)
      for (const hex of [row.primary, row.secondary, row.accent, row.background, row.foreground]) {
        expect(hex, row.key).toMatch(HEX)
      }
      expect(row.reason.length, row.key).toBeGreaterThan(0)
      expect(row.keywords.length, row.key).toBeGreaterThan(0)
    }
  })

  it('has unique, normalised keys', () => {
    const keys = INDUSTRY_TABLE.map((r) => r.key)
    expect(new Set(keys).size).toBe(keys.length)
    for (const key of keys) expect(key).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  })
})

describe('matchIndustry', () => {
  it('finds SaaS first', () => {
    const [first] = matchIndustry({ industry: 'SaaS' })
    expect(first?.key).toBe('saas-general')
    expect(first?.reason).toMatch(/blue/i)
  })

  it('finds fintech', () => {
    expect(matchIndustry({ industry: 'fintech' })[0]?.key).toBe('fintech-crypto')
  })

  it('finds kids education', () => {
    const keys = matchIndustry({ industry: 'kids education' }).map((m) => m.key)
    expect(keys[0]).toBe('kids-learning-abc-math')
  })

  it('finds a restaurant', () => {
    expect(matchIndustry({ industry: 'restaurant' })[0]?.key).toBe('restaurant-food-service')
  })

  it('returns an empty list for an unknown industry', () => {
    expect(matchIndustry({ industry: 'underwater basket weaving' })).toEqual([])
    expect(matchIndustry({})).toEqual([])
  })

  it('is deterministic and ranked by score', () => {
    const a = matchIndustry({ industry: 'health', attributes: ['calm'] })
    const b = matchIndustry({ industry: 'health', attributes: ['calm'] })
    expect(a).toEqual(b)
    for (let i = 1; i < a.length; i++) expect(a[i - 1]!.score).toBeGreaterThanOrEqual(a[i]!.score)
  })

  it('returns results shaped as IndustrySeed', () => {
    const [first] = matchIndustry({ industry: 'bakery' })
    expect(first).toBeDefined()
    expect(IndustrySeedSchema.safeParse(first).success).toBe(true)
    expect(first?.seeds.primary).toMatch(HEX)
  })
})
