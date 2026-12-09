import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { ModuleView } from '@shared/modules'
import { voicePackView } from '../lib/voice-pack-view'
import { VoicePackCard } from './VoicePackCard'

const m: ModuleView = {
  id: 'voice-pack',
  name: 'Voice pack',
  purpose: '',
  version: '1.0.0',
  license: 'Unconfirmed: sample provenance pending owner',
  required: false,
  sizeBytes: 17_980_049,
  state: 'missing',
}
const html = (p: Partial<ModuleView> = {}) =>
  renderToStaticMarkup(
    <VoicePackCard
      view={voicePackView({ ...m, ...p }, { skipped: false })}
      onAction={() => undefined}
    />,
  )

describe('VoicePackCard', () => {
  it('shows size, the licence as written, the rights note and the three choices', () => {
    const out = html()
    expect(out).toContain('17 MB')
    expect(out).toContain('Unconfirmed: sample provenance pending owner')
    expect(out).toContain('not confirmed')
    expect(out).toContain('Download voice pack')
    expect(out).toContain('Import from a file')
    expect(out).toContain('Skip, I will use my own voices')
  })
  it('shows progress while downloading and the error after a failure', () => {
    expect(html({ state: 'downloading', progress: { doneBytes: 1, totalBytes: 2 } })).toContain(
      'Cancel',
    )
    expect(html({ error: 'Network lost' })).toContain('Network lost')
  })
})
