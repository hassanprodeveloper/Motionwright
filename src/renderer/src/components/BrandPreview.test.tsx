import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { emptyDraft } from '../lib/brand-view'
import { BrandPreview } from './BrandPreview'

const html = (voiceId: string, removedVoice = '') =>
  renderToStaticMarkup(<BrandPreview draft={{ ...emptyDraft(), voiceId, removedVoice }} />)

describe('BrandPreview voice', () => {
  it('shows a chosen sample voice by name', () => {
    expect(html('sample:arlo')).toContain('Voice sample: Arlo')
  })
  it('says the voice is no longer available when the kit named a removed one', () => {
    expect(html('', 'af_heart')).toContain('Voice no longer available')
  })
  it('shows nothing when there is no voice', () => {
    expect(html('')).not.toContain('brand-preview-voice')
  })
})
