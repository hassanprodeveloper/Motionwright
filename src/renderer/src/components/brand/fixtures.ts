import { BrandKit } from '@shared/brand-kit'

/** A saved kit for the viewer tests. */
export const kit = BrandKit.parse({
  id: '6f2feee9-84db-43e0-a597-1c2f42e5b0b8',
  version: 3,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-11T10:00:00.000Z',
  name: 'Acme',
  palette: [
    { role: 'primary', hex: '#c2410c', name: 'Ember' },
    { role: 'background', hex: '#0b0b0f' },
    { role: 'text', hex: '#fafafa' },
  ],
  fonts: {
    heading: { family: 'Poppins', weights: [700] },
    body: { family: 'Inter', weights: [400, 700] },
  },
  tone: 'warm, direct',
  voice: { kind: 'preset', id: 'af_heart', speed: 1.1 },
  rules: { do: ['Sentence case headlines'], dont: ['No emoji icons'] },
})
