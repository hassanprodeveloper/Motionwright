import { describe, expect, it } from 'vitest'
import { availabilityOf, createRequirementChecker } from './requirements'

const probes = (ok: string[]) => {
  const has = async (id: string) => {
    if (id === 'boom') throw new Error('probe failed')
    return ok.includes(id)
  }
  return { module: has, setting: has, credential: has }
}

describe('spec 048 requirement checker', () => {
  it('AC-17 checks each kind through its probe with plain fix text', async () => {
    const c = createRequirementChecker(probes(['ffmpeg']))
    expect(await c.check({ kind: 'module', id: 'ffmpeg' })).toEqual({ met: true })
    expect(await c.check({ kind: 'module', id: 'chrome' })).toEqual({
      met: false,
      fix: 'Install chrome in Settings → Modules.',
    })
    expect(await c.check({ kind: 'setting', id: 'research' })).toEqual({
      met: false,
      fix: 'Turn on research in Settings.',
    })
    expect(await c.check({ kind: 'credential', id: 'kling' })).toEqual({
      met: false,
      fix: 'Add your kling key in Settings.',
    })
  })

  it('AC-17 a probe that throws counts as not met', async () => {
    const c = createRequirementChecker(probes([]))
    expect((await c.check({ kind: 'module', id: 'boom' })).met).toBe(false)
  })

  it('AC-13 availabilityOf lists every unmet requirement once and joins the fixes', async () => {
    const c = createRequirementChecker(probes(['ffmpeg']))
    const chrome = { kind: 'module', id: 'chrome' } as const
    const res = await availabilityOf(c, [
      chrome,
      { kind: 'module', id: 'ffmpeg' },
      chrome,
      { kind: 'setting', id: 'research' },
    ])
    expect(res).toEqual({
      state: 'missing',
      missing: [chrome, { kind: 'setting', id: 'research' }],
      fix: 'Install chrome in Settings → Modules. Turn on research in Settings.',
    })
    expect(await availabilityOf(c, [])).toEqual({ state: 'ready' })
  })
})
