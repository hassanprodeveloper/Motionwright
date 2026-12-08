import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ipcContract } from '@shared/ipc/contract'
import { PRESETS, presetOf } from '@shared/presets'
import { createGenerationStore } from '../../generations/store'
import { presetHandlers } from './presets'

const setup = async () => {
  const store = createGenerationStore(join(await mkdtemp(join(tmpdir(), 'mw-ph-')), 'g'))
  return { store, h: presetHandlers(store) }
}

describe('preset handlers', () => {
  it('lists every preset and the output matches the contract', async () => {
    const { h } = await setup()
    const out = await h['presets:list']()
    expect(out).toHaveLength(PRESETS.length)
    expect(ipcContract['presets:list'].output.safeParse(out).success).toBe(true)
  })

  it('gets the current preset of a destination', async () => {
    const { h } = await setup()
    expect(await h['presets:get']({ destination: 'ad' })).toEqual(presetOf('ad'))
  })

  it('gets the snapshot of a generation when its id is given', async () => {
    const { h, store } = await setup()
    const g = await store.create({ kind: 'video', destination: 'youtube-short', title: 'T' })
    const old = { ...presetOf('youtube-short'), ratio: '9:16 old' }
    await writeFile(join(store.folder(g.id), 'preset.json'), JSON.stringify(old))
    const out = await h['presets:get']({ destination: 'youtube-short', generationId: g.id })
    expect(out.ratio).toBe('9:16 old')
  })

  it('refuses an unknown destination at the contract', () => {
    expect(ipcContract['presets:get'].input.safeParse({ destination: 'tiktok' }).success).toBe(
      false,
    )
  })
})
