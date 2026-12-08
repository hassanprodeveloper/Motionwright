import type { BrandKitInput } from '@shared/brand'

/** A valid kit input for tests. */
export const input = (name = 'Acme'): BrandKitInput => ({
  name,
  colors: {
    primary: '#112233',
    secondary: '#445566',
    accent: '#ff5500',
    background: '#ffffff',
    text: '#000000',
  },
  fonts: { heading: { family: 'Inter' }, body: { family: 'Georgia' } },
  style: null,
  voice: null,
  tone: 'Friendly',
})
