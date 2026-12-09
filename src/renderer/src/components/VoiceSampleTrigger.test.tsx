import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { VoiceSampleTrigger } from './VoiceSampleTrigger'

const noop = () => undefined
const html = (canChoose: boolean, selected?: string) =>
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
      onOpen={noop}
      onOpenSetup={noop}
    />,
  )

describe('VoiceSampleTrigger', () => {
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
  it('names the chosen sample', () => {
    expect(html(true, 'Voice sample: Arlo (Confident and clear, Concierge)')).toContain('Arlo')
  })
})
