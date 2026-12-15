import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { BrandKitSummary } from '@shared/brand-kit'
import { logoUrlOf, MAKE_KIT_PROMPT, orderKits } from '../../lib/brand/brand-page-view'
import { BrandKitGrid } from './BrandKitGrid'
import { kit } from './fixtures'

const saved: BrandKitSummary = {
  id: kit.id,
  status: 'saved',
  name: 'Acme',
  version: 3,
  updatedAt: '2026-12-11T10:00:00.000Z',
  swatch: ['#c2410c'],
}
const draft: BrandKitSummary = {
  ...saved,
  id: '11111111-1111-4111-8111-111111111111',
  status: 'draft',
  sessionId: '22222222-2222-4222-8222-222222222222',
  name: 'Zed',
  updatedAt: '2026-12-01T10:00:00.000Z',
}
const noop = () => undefined
const html = (kits: BrandKitSummary[], onMake = noop) =>
  renderToStaticMarkup(
    <BrandKitGrid
      kits={kits}
      onOpen={noop}
      onEditInChat={noop}
      onDelete={noop}
      onOpenChat={noop}
      onMake={onMake}
    />,
  )

describe('the Brand kits page', () => {
  it('lists kits and drafts in one grid, the draft with a Draft badge and Open chat', () => {
    const out = html([saved, draft])
    expect(out).toContain('Acme')
    expect(out).toContain('Zed')
    expect(out).toContain('Draft')
    expect(out).toContain('Open chat')
  })

  it('offers the agent when there are no kits', () => {
    const out = html([])
    expect(out).toContain('No brand kits yet')
    expect(out).toContain('Make a brand kit with the agent')
    expect(MAKE_KIT_PROMPT).toMatch(/brand kit/)
  })

  it('puts drafts first, then newest kits', () => {
    const older = {
      ...saved,
      id: '33333333-3333-4333-8333-333333333333',
      updatedAt: '2026-11-01T10:00:00.000Z',
    }
    expect(orderKits([older, saved, draft]).map((k) => k.id)).toEqual([
      draft.id,
      saved.id,
      older.id,
    ])
  })

  it('finds the logo url in the element library', () => {
    const withLogo = { ...kit, logo: { id: 'e1', kind: 'logo' as const } }
    const el = { id: 'e1', url: 'app-media://logo.png' } as Parameters<typeof logoUrlOf>[1][number]
    expect(logoUrlOf(withLogo, [el])).toBe('app-media://logo.png')
    expect(logoUrlOf(kit, [el])).toBeNull()
  })
})
