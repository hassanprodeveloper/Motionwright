import type { VoicePackView } from '../../../lib/voice-pack-view'

/**
 * What the kept `VoicePackCard` shows in the Library when the pack is missing: only the download offer.
 * Import from a file and skip stay on the Setup page, which has the full module state (spec 038).
 */
export const missingPackView = (): VoicePackView => ({
  kind: 'missing',
  title: 'Voice pack',
  copy: 'The voice pack is optional: 70 sample voices you can play and mention with @. Your own recordings work without it.',
  facts: [],
  actions: [{ id: 'download', label: 'Download the voice pack' }],
  isProminent: false,
  isImporting: false,
})
