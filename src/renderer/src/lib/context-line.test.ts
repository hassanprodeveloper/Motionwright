import { describe, expect, it } from 'vitest'
import type { Generation } from '@shared/generation'
import { contextParts, createdLine } from './context-line'

const generation: Generation = {
  id: '3f2b8c1e-5d6a-4b7c-9e8f-0a1b2c3d4e5f',
  title: 'T',
  kind: 'video',
  destination: 'youtube-video',
  createdAt: '2026-01-01',
}

describe('contextParts', () => {
  it('is empty until the generation has loaded', () => {
    expect(contextParts({ generation: null, isResearchOn: true })).toEqual([])
  })
  it('names the kind, the brand kit and research state', () => {
    const parts = contextParts({ generation, brandKitName: 'Acme', isResearchOn: false })
    expect(parts[1]).toBe('Brand kit: Acme')
    expect(parts[2]).toBe('Web research off')
    expect(parts[0]).toMatch(/^Video · /)
  })
  it('leaves the brand kit out when none is chosen', () => {
    expect(contextParts({ generation, isResearchOn: true })).toHaveLength(2)
  })
})

describe('createdLine', () => {
  it('summarises a draft result', () => {
    expect(
      createdLine({
        type: 'result',
        id: 'r',
        stage: 'draft',
        versionId: 'v2',
        file: 'a.mp4',
        width: 1080,
        height: 1920,
      }),
    ).toBe('Created v2 · draft · 1080×1920')
  })
})
