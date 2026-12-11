import type { PackElement } from './pack-voices'

/** Test fixture only: one installed pack voice. */
export const packVoice: PackElement = {
  id: 'pack-arlo',
  kind: 'voice',
  name: 'Arlo',
  file: 'tools:voice-pack/arlo.wav',
  source: 'pack',
  seconds: 2.5,
  tags: [],
  createdAt: '2026-12-01T00:00:00.000Z',
  bytes: 120_044,
}
