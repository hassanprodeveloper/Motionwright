import { describe, expect, it } from 'vitest'
import { presetOf } from '@shared/presets'
import { limitRows, overlayInsets, safeAreaCaption, summaryLines } from './preset-view'

describe('summaryLines', () => {
  it('shows size, ratio, length and deliverable for a Short', () => {
    expect(summaryLines(presetOf('youtube-short'))).toEqual([
      '1080x1920 (9:16)',
      'Up to 180 seconds',
      'MP4 (H.264, AAC)',
    ])
  })
  it('labels an unverified length as an app default', () => {
    expect(summaryLines(presetOf('instagram-reel'))[1]).toBe(
      'Up to 90 seconds (app default, not confirmed by the platform)',
    )
  })
  it('counts slides and pages', () => {
    expect(summaryLines(presetOf('instagram-carousel'))[1]).toBe('Up to 10 slides')
    expect(summaryLines(presetOf('linkedin-document'))[1]).toBe('Up to 20 pages')
  })
  it('has no length line for a poster', () => {
    expect(summaryLines(presetOf('poster'))).toEqual(['1080x1620 (2:3)', 'PNG'])
  })
})

describe('limitRows', () => {
  it('splits documented limits (with source) from app defaults', () => {
    const rows = limitRows(presetOf('youtube-short'))
    expect(rows.find((r) => r.status === 'documented')).toMatchObject({
      badge: 'Documented',
      source: 'https://support.google.com/youtube/answer/10059070',
    })
    expect(rows.find((r) => r.status === 'unverified')).toMatchObject({
      badge: 'App default',
      source: null,
    })
  })
})

describe('safe area', () => {
  it('turns insets into CSS percentages', () => {
    expect(overlayInsets(presetOf('instagram-reel').safeArea)).toEqual({
      top: '12%',
      right: '6%',
      bottom: '20%',
      left: '6%',
    })
  })
  it('captions an unverified safe area as an app default', () => {
    expect(safeAreaCaption(presetOf('youtube-short').safeArea)).toBe(
      'Safe area: top 12%, bottom 20%, sides 6% (app default)',
    )
    expect(safeAreaCaption(presetOf('poster').safeArea)).toBe(
      'Safe area: 5% on every side (app default)',
    )
  })
})
