import { describe, expect, it } from 'vitest'
import { DestinationPreset, Limit } from './schema'

const limit = {
  field: 'duration',
  value: 'up to 3 minutes',
  status: 'documented',
  source: 'https://support.google.com/youtube/answer/10059070',
  checkedAt: '2026-12-09',
}

const preset = {
  id: 'youtube-short',
  label: 'YouTube Short',
  kind: 'video',
  canvas: { width: 1080, height: 1920 },
  ratio: '9:16',
  formats: { deliverable: 'MP4', previewMime: 'video/mp4' },
  duration: { min: 1, max: 180, appMax: 180 },
  fps: 30,
  safeArea: { top: 0.12, right: 0.06, bottom: 0.2, left: 0.06, status: 'unverified' },
  limits: [limit],
  questions: [{ id: 'hook', label: 'Opening hook', kind: 'text' }],
}

describe('Limit', () => {
  it('accepts a documented limit with an https source and a date', () => {
    expect(Limit.safeParse(limit).success).toBe(true)
  })
  it('rejects a documented limit without a source', () => {
    expect(Limit.safeParse({ ...limit, source: null }).success).toBe(false)
  })
  it('rejects a documented limit with a non-https source', () => {
    expect(Limit.safeParse({ ...limit, source: 'http://example.com' }).success).toBe(false)
  })
  it('rejects a documented limit without a checked date', () => {
    expect(Limit.safeParse({ ...limit, checkedAt: null }).success).toBe(false)
  })
  it('accepts an unverified limit with no source', () => {
    const r = Limit.safeParse({ ...limit, status: 'unverified', source: null, checkedAt: null })
    expect(r.success).toBe(true)
  })
})

describe('DestinationPreset', () => {
  it('accepts a complete preset', () => {
    expect(DestinationPreset.safeParse(preset).success).toBe(true)
  })
  it('rejects a safe area inset above 0.4', () => {
    const bad = { ...preset, safeArea: { ...preset.safeArea, top: 0.5 } }
    expect(DestinationPreset.safeParse(bad).success).toBe(false)
  })
  it('rejects appMax above the platform maximum', () => {
    const bad = { ...preset, duration: { min: 1, max: 60, appMax: 90 } }
    expect(DestinationPreset.safeParse(bad).success).toBe(false)
  })
  it('rejects a select question without options', () => {
    const bad = { ...preset, questions: [{ id: 'x', label: 'X', kind: 'select' }] }
    expect(DestinationPreset.safeParse(bad).success).toBe(false)
  })
})
