import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { presetOf } from '@shared/presets'
import { createGenerationStore } from '../generations/store'
import { readPreset, writeSnapshot } from './snapshot'

let dir: string
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'mw-preset-'))
})

describe('preset snapshot', () => {
  it('writes preset.json and reads it back', async () => {
    await writeSnapshot(dir, presetOf('youtube-short'))
    expect(JSON.parse(await readFile(join(dir, 'preset.json'), 'utf8')).id).toBe('youtube-short')
    expect(await readPreset(dir, 'youtube-short')).toEqual(presetOf('youtube-short'))
  })

  it('reads the saved file, not the current code', async () => {
    const old = { ...presetOf('youtube-short'), canvas: { width: 720, height: 1280 } }
    await writeFile(join(dir, 'preset.json'), JSON.stringify(old))
    expect((await readPreset(dir, 'youtube-short')).canvas).toEqual({ width: 720, height: 1280 })
  })

  it('gives an old generation the current preset on first read and saves it', async () => {
    expect(await readPreset(dir, 'instagram-post')).toEqual(presetOf('instagram-post'))
    expect(JSON.parse(await readFile(join(dir, 'preset.json'), 'utf8')).id).toBe('instagram-post')
  })

  it('replaces an unreadable or mismatching file with the current preset', async () => {
    await writeFile(join(dir, 'preset.json'), '{not json')
    expect(await readPreset(dir, 'ad')).toEqual(presetOf('ad'))
    await writeFile(join(dir, 'preset.json'), JSON.stringify(presetOf('poster')))
    expect((await readPreset(dir, 'ad')).id).toBe('ad')
  })

  it('is written when a generation is created', async () => {
    const root = await mkdtemp(join(tmpdir(), 'mw-gen-'))
    const store = createGenerationStore(root)
    const g = await store.create({ kind: 'video', destination: 'instagram-reel', title: 'T' })
    const saved = JSON.parse(await readFile(join(root, g.id, 'preset.json'), 'utf8'))
    expect(saved.canvas).toEqual({ width: 1080, height: 1920 })
  })
})
