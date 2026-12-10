import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { VOICE_SLOW_NOTICE } from '@shared/voice-notices'
import { VoiceSampleTrigger } from './VoiceSampleTrigger'

const noop = () => undefined
const html = (canChoose: boolean, selected?: string, isUnavailable = false) =>
  renderToStaticMarkup(
    <VoiceSampleTrigger
      availability={
        canChoose
          ? { canChoose: true }
          : {
              canChoose: false,
              reason: 'Install the voice pack in Setup to choose a sample voice.',
            }
      }
      selectedLabel={selected}
      isUnavailable={isUnavailable}
      onOpen={noop}
      onOpenSetup={noop}
    />,
  )

describe('VoiceSampleTrigger', () => {
  it('warns that speaking can take minutes on older computers', () => {
    expect(html(true)).toContain(VOICE_SLOW_NOTICE)
  })
  it('opens the sample list when the pack is installed, with no Setup link', () => {
    const out = html(true)
    expect(out).toContain('Choose a sample voice')
    expect(out).not.toMatch(/<button[^>]*disabled/)
    expect(out).not.toContain('Open Setup')
  })
  it('is disabled with a link to Setup when the pack is missing', () => {
    const out = html(false)
    expect(out).toMatch(/<button[^>]*disabled[^>]*>/)
    expect(out).toContain('Open Setup')
    expect(out).toContain('Install the voice pack in Setup')
  })
  it('says the voice is no longer available and offers a replacement with one click', () => {
    const out = html(true, undefined, true)
    expect(out).toContain('Voice no longer available')
    expect(out).toContain('Choose a replacement voice')
    expect(html(true)).not.toContain('no longer available')
  })
  it('names the chosen sample', () => {
    expect(html(true, 'Voice sample: Arlo (Confident and clear, Concierge)')).toContain('Arlo')
  })
})
