import { describe, expect, it } from 'vitest'
import type { FontCandidate } from '@shared/fonts'
import { checkFont } from './font-usable'

const file: FontCandidate = {
  id: 'a',
  family: 'Lora',
  ext: 'woff2',
  origin: 'catalogue',
  file: 'lora.woff2',
}
const facts = (installed: string[], embedded: FontCandidate[] = []) => ({
  isInstalled: async (f: string) => installed.some((i) => i.toLowerCase() === f.toLowerCase()),
  embedded: async (f: string) => embedded.find((e) => e.family.toLowerCase() === f.toLowerCase()),
})

describe('checkFont', () => {
  it('is installed when the family is in the system list (case does not matter)', async () => {
    expect(await checkFont(' arial ', facts(['Arial']))).toEqual({
      family: 'arial',
      state: 'installed',
    })
  })

  it('is embedded when a file is stored, and says where it came from', async () => {
    expect(await checkFont('lora', facts([], [file]))).toEqual({
      family: 'Lora',
      state: 'embedded',
      origin: 'catalogue',
    })
  })

  it('prefers the stored file over the installed copy, so the video does not depend on this computer', async () => {
    expect((await checkFont('Lora', facts(['Lora'], [file]))).state).toBe('embedded')
  })

  it('refuses a family that is neither, with the install message', async () => {
    expect(await checkFont('Nope Sans', facts(['Arial']))).toEqual({
      family: 'Nope Sans',
      state: 'unusable',
      message:
        'Nope Sans is not installed on this computer. Install it, then press Refresh, or add the font file.',
    })
  })
})
