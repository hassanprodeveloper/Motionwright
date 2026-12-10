import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { MessageBlock } from '@shared/blocks'
import { PaletteOptionsBlock } from './PaletteOptionsBlock'

const palette = (id: string, name: string, recommended = false) => ({
  id,
  name,
  reason: `${name} reason`,
  swatches: [
    { role: 'primary' as const, hex: '#0a7d5a' },
    { role: 'secondary' as const, hex: '#3a665d' },
    { role: 'accent' as const, hex: '#c2410c' },
    { role: 'background' as const, hex: '#f7f8f8' },
    { role: 'text' as const, hex: '#222222' },
  ],
  badges: [
    { label: 'Text on background', ratio: 12.3, pass: true },
    { label: 'Accent on background', ratio: 4.1, pass: true },
  ],
  ...(recommended ? { recommended: true } : {}),
})
const block = {
  type: 'palette-options',
  id: 'b1',
  palettes: [palette('p1', 'Balanced light', true), palette('p2', 'Vivid light')],
} satisfies MessageBlock
const html = (chosen?: string) =>
  renderToStaticMarkup(
    <PaletteOptionsBlock
      block={{ ...block, ...(chosen ? { chosen } : {}) }}
      onUse={() => undefined}
    />,
  )

describe('PaletteOptionsBlock', () => {
  it('shows each palette with name, reason, swatches, contrast badges and the recommendation', () => {
    const h = html()
    expect(h).toContain('Balanced light')
    expect(h).toContain('Vivid light reason')
    expect(h).toContain('background:#0a7d5a')
    expect(h).toContain('Text on background 12.3:1')
    expect(h).toContain('Recommended')
    const plain = {
      ...block,
      palettes: block.palettes.map((p) => ({ ...p, recommended: undefined })),
    }
    expect(
      renderToStaticMarkup(<PaletteOptionsBlock block={plain} onUse={() => undefined} />),
    ).not.toContain('Recommended')
  })
  it('offers Use this palette for each palette until one is chosen', () => {
    expect(html().match(/Use this palette/g)).toHaveLength(2)
    const h = html('p2')
    expect(h.match(/Use this palette/g) ?? []).toHaveLength(1)
    expect(h).toContain('In your draft')
  })
})
