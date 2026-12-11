import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { OwnVoicesApi } from '../lib/use-own-voices'
import { OwnVoicesSection } from './OwnVoicesSection'

const api = (uploads: OwnVoicesApi['uploads']): OwnVoicesApi => ({
  uploads,
  pick: async () => null,
  add: async () => Promise.reject(new Error('unused')),
  addRecording: async () => Promise.reject(new Error('unused')),
  rename: async () => undefined,
  remove: async () => undefined,
  usage: async () => [],
  previewUrl: async () => null,
})

describe('OwnVoicesSection', () => {
  it('invites the first voice with an Add voice button', () => {
    const out = renderToStaticMarkup(<OwnVoicesSection voices={api([])} />)
    expect(out).toContain('My voices')
    expect(out).toContain('Add voice')
    expect(out).toContain('No voice of your own yet')
  })
  it('lists voices with play and a menu for rename and delete', () => {
    const out = renderToStaticMarkup(
      <OwnVoicesSection voices={api([{ id: 'a1', name: 'Ana', seconds: 12, createdAt: 'x' }])} />,
    )
    expect(out).toContain('Ana')
    expect(out).toContain('Play Ana')
    expect(out).toContain('More options for Ana')
    expect(out).not.toMatch(/clone|reference/i)
  })
})
