import { describe, expect, it, vi } from 'vitest'
import { fontsContract } from '@shared/ipc/harness/contract-fonts'
import { CATALOGUE } from './catalogue'
import { createFontsService } from './service'
import { createSystemFonts } from './system-fonts'

describe('fonts service', () => {
  it('lists installed families, the catalogue and the session files; the answer fits the contract', async () => {
    const mine = [{ id: 'f1', family: 'Mine', origin: 'upload' as const }]
    const service = createFontsService({
      system: createSystemFonts(async () => ['Menlo', 'Arial']),
      mine: async () => mine,
    })
    const out = await service.list()
    expect(out.installed).toEqual(['Arial', 'Menlo'])
    expect(out.catalogue).toHaveLength(CATALOGUE.length)
    expect(out.mine).toEqual(mine)
    expect(fontsContract['fonts:list'].output.safeParse(out).success).toBe(true)
  })

  it('has no session files without a session, and refresh reads the system again', async () => {
    const read = vi.fn().mockResolvedValueOnce(['A']).mockResolvedValueOnce(['A', 'B'])
    const service = createFontsService({ system: createSystemFonts(read), mine: async () => [] })
    expect((await service.list()).installed).toEqual(['A'])
    expect((await service.list(true)).installed).toEqual(['A', 'B'])
  })
})
