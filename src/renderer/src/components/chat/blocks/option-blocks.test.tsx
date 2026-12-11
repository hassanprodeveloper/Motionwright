import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ChatBlock } from '@shared/chat-blocks'
import { fontOptionLine, usedLabel } from '../../../lib/chat/font-options-view'
import { FontOptionsBlock } from './FontOptionsBlock'
import { PaletteOptionsBlock } from './PaletteOptionsBlock'

const swatches = (['primary', 'secondary', 'accent', 'background', 'text'] as const).map(
  (role, i) => ({ role, hex: `#${String(i).repeat(6)}` }),
)
const palette = {
  id: 'p1',
  name: 'Ember',
  reason: 'Warm and readable.',
  swatches,
  badges: [{ label: 'Text on background', ratio: 12.3, pass: true }],
  recommended: true,
  warnings: ['Two colours look alike to some colour-blind people.'],
}

function paletteBlock(extra: Record<string, unknown> = {}) {
  const block = ChatBlock.parse({
    type: 'palette-options',
    id: 'b1',
    palettes: [palette],
    ...extra,
  })
  if (block.type !== 'palette-options') throw new Error('wrong block')
  return block
}

describe('palette-options and font-options chat blocks (spec 057)', () => {
  it('both kinds are valid chat blocks', () => {
    expect(paletteBlock().palettes).toHaveLength(1)
    expect(
      ChatBlock.safeParse({
        type: 'font-options',
        id: 'b2',
        fonts: [{ id: 'f1', family: 'Lora', source: 'catalogue' }],
      }).success,
    ).toBe(true)
  })

  it('the palette card shows name, reason, contrast badge, warning and the Use button', () => {
    const html = renderToStaticMarkup(<PaletteOptionsBlock block={paletteBlock()} />)
    for (const text of ['Ember', 'Warm and readable.', 'Text on background 12.3:1', 'Recommended'])
      expect(html).toContain(text)
    expect(html).toContain('colour-blind')
    expect(html).toMatch(/>Use this palette</)
  })

  it('an applied palette shows that it is in the kit and has no button', () => {
    const html = renderToStaticMarkup(
      <PaletteOptionsBlock block={paletteBlock({ appliedId: 'p1' })} />,
    )
    expect(html).toContain('In your kit')
    expect(html).not.toMatch(/>Use this palette</)
  })

  it('the font card has Heading, Body and Both buttons and says where each font comes from', () => {
    const block = ChatBlock.parse({
      type: 'font-options',
      id: 'b2',
      fonts: [
        { id: 'f1', family: 'Lora', source: 'catalogue', category: 'serif', licence: 'OFL-1.1' },
      ],
    })
    if (block.type !== 'font-options') throw new Error('wrong block')
    const html = renderToStaticMarkup(<FontOptionsBlock block={block} />)
    expect(html).toContain('Lora')
    expect(html).toContain('serif · OFL-1.1 · Free font, downloaded when you pick it')
    for (const label of ['Heading', 'Body', 'Both']) expect(html).toContain(`>${label}<`)
  })

  it('usedLabel says which role a picked font has', () => {
    expect(usedLabel(undefined, 'f1')).toBeUndefined()
    expect(usedLabel([{ id: 'f1', role: 'heading' }], 'f1')).toBe('Used for heading')
    expect(usedLabel([{ id: 'f1', role: 'both' }], 'f1')).toBe('Used for heading and body')
    expect(fontOptionLine({ id: 'x', family: 'Arial', source: 'installed' })).toBe(
      'Installed on this computer',
    )
  })
})
