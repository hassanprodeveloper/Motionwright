import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { MessageBlock } from '@shared/blocks'
import { LogoConceptsBlock } from './LogoConceptsBlock'

const block = {
  type: 'logo-concepts',
  id: 'b1',
  concepts: [
    {
      candidateId: 'c1',
      previewUrl: 'app-media://brand-session/s/c1.svg',
      label: 'Path',
      idea: 'a bakery path',
    },
    {
      candidateId: 'c2',
      previewUrl: 'app-media://brand-session/s/c2.svg',
      label: 'Seed',
      idea: 'a seed',
    },
  ],
  recommended: 'Seed',
} satisfies MessageBlock
const html = (chosen?: string) =>
  renderToStaticMarkup(
    <LogoConceptsBlock block={block} pick={{ chosen, onPick: () => undefined }} />,
  )

describe('LogoConceptsBlock', () => {
  it('shows every concept with its idea, the small sizes and the recommendation', () => {
    const h = html()
    expect(h).toContain('Path')
    expect(h).toContain('a seed')
    expect(h).toContain('Recommended')
    expect(h).toContain('width:16px')
    expect(h).toContain('brightness(0)')
  })
  it('offers Use as logo for each concept, and marks the chosen one', () => {
    expect(html().match(/Use as logo/g)).toHaveLength(2)
    const h = html('c1')
    expect(h.match(/Use as logo/g)).toHaveLength(1)
    expect(h).toContain('Chosen')
  })
})
