import { describe, expect, it } from 'vitest'
import { LogoCreateInput, LogoExportInput, LogoRefineInput } from './inputs'

const svg =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><circle cx="256" cy="256" r="200"/></svg>'
const concept = { title: 'Circle mark', svg }
const id = '6f2feee9-84db-43e0-a597-1c2f42e5b0b8'

describe('AC-6 logo input schemas', () => {
  it('logo_create takes 2..6 concepts with an svg each', () => {
    expect(
      LogoCreateInput.safeParse({
        name: 'acme-logo',
        brandName: 'Acme',
        concepts: [concept, concept],
      }).success,
    ).toBe(true)
    expect(
      LogoCreateInput.safeParse({ name: 'acme-logo', brandName: 'Acme', concepts: [concept] })
        .success,
    ).toBe(false)
    expect(
      LogoCreateInput.safeParse({
        name: 'a',
        brandName: 'A',
        concepts: [concept, { title: 'x', svg: '<div>not an svg at all</div>' }],
      }).success,
    ).toBe(false)
  })
  it('logo_refine accepts an xml prolog and a concept number', () => {
    expect(
      LogoRefineInput.safeParse({
        name: 'a',
        title: 'Acme logo',
        svg: `<?xml version="1.0"?>\n${svg}`,
        basedOn: 2,
      }).success,
    ).toBe(true)
    expect(
      LogoRefineInput.safeParse({ name: 'a', title: 'Acme logo', svg, basedOn: 7 }).success,
    ).toBe(false)
  })
  it('logo_export defaults sizes and transparency, refuses duplicates and out-of-range sizes', () => {
    expect(LogoExportInput.parse({ outputId: id })).toMatchObject({
      sizes: [64, 256, 512, 1024],
      background: 'transparent',
    })
    expect(LogoExportInput.parse({ outputId: id, background: '#FFFFFF' }).background).toBe(
      '#ffffff',
    )
    expect(LogoExportInput.safeParse({ outputId: id, sizes: [64, 64] }).success).toBe(false)
    expect(LogoExportInput.safeParse({ outputId: id, sizes: [8] }).success).toBe(false)
  })
})
