import type { DesignBrief } from './design-brief'

/** A complete brief used by tests. */
export const sample: DesignBrief = {
  version: 1,
  name: 'Spring Reel',
  colors: { primary: '#112233', accent: '#ff5500' },
  typography: { heading: { family: 'Inter', size: '48px', weight: 700 }, body: { family: 'Lora' } },
  motion: { pace: 'fast', durationMs: 300, easing: 'power2.out' },
  layout: 'Vertical 1080x1920, big text in the middle.',
  audio: { voice: { id: 'sample:arlo', speed: 1 }, music: 'generated', captions: true },
  style: 'clean-motion',
  source: { kind: 'video', destination: 'instagram-reel', brandKit: 'Acme' },
  notes: {
    overview: 'Bold and quick.',
    tone: 'Friendly',
    dos: ['Big type'],
    donts: ['No emoji'],
    other: '',
  },
}
