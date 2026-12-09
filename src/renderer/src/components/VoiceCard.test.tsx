import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { findVoiceSample } from '@shared/voice-samples'
import { VoiceCard } from './VoiceCard'

const zephyr = findVoiceSample('zephyr')
if (!zephyr) throw new Error('catalogue lost Zephyr')
const noop = () => undefined
const html = (p: Partial<Parameters<typeof VoiceCard>[0]> = {}) =>
  renderToStaticMarkup(<VoiceCard sample={zephyr} canPlay onPlay={noop} onStop={noop} {...p} />)

describe('VoiceCard', () => {
  it('shows the facts and an accessible Play button', () => {
    const out = html()
    expect(out).toContain('Zephyr')
    expect(out).toContain(zephyr.style)
    expect(out).toContain(zephyr.useCase)
    expect(out).toContain('Play Zephyr sample')
  })
  it('offers Pause while playing', () => {
    expect(html({ isPlaying: true })).toContain('Pause Zephyr sample')
  })
  it('disables Play when the pack is not installed', () => {
    expect(html({ canPlay: false })).toMatch(
      /<button[^>]*disabled[^>]*Play Zephyr sample|Play Zephyr sample[^>]*disabled/,
    )
  })
  it('explains a failed play', () => {
    expect(html({ problem: 'unavailable' })).toContain('missing from the voice pack')
  })
  it('adds a Choose button only when a handler is given', () => {
    expect(html()).not.toContain('Choose Zephyr')
    expect(html({ onSelect: noop, isSelected: true })).toContain('Choose Zephyr')
  })
})
