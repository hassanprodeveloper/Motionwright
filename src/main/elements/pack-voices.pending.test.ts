import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { voicePackDir } from '../voices/pack'
import { createPackVoices } from './pack-voices'
import { wavHeader } from './wav-fixture'

let toolsDir: string
let arlo: string
let bytes: number
beforeEach(async () => {
  toolsDir = await mkdtemp(join(tmpdir(), 'mw-pack-voices-'))
  await mkdir(voicePackDir(toolsDir), { recursive: true })
  arlo = join(voicePackDir(toolsDir), 'Arlo.wav')
  const file = Buffer.concat([wavHeader(48_000, 120_000), Buffer.alloc(120_000)])
  bytes = file.length
  await writeFile(arlo, file)
})
afterEach(() => rm(toolsDir, { recursive: true, force: true }))

describe('AC-51 installed voice-pack samples are read-only voice elements', () => {
  it('lists each sample on disk with seconds from its WAV header and bytes from the file', async () => {
    const packs = createPackVoices({ toolsDir, installed: async () => true })
    const list = await packs.list()
    expect(list).toHaveLength(1)
    expect(list[0]).toMatchObject({
      id: 'pack-arlo',
      kind: 'voice',
      name: 'Arlo',
      source: 'pack',
      seconds: 2.5,
      bytes,
      tags: [],
    })
    expect(list[0]?.file).toMatch(/^tools:voice-pack\/.*Arlo\.wav$/)
  })

  it('gives the file path and the voice-sample url; an unknown id has no path', async () => {
    const packs = createPackVoices({ toolsDir, installed: async () => true })
    expect(await packs.path('pack-arlo')).toBe(arlo)
    expect(await packs.path('pack-nobody')).toBeUndefined()
    expect(packs.url('pack-arlo')).toBe('app-media://voice-sample/arlo')
  })

  it('lists nothing and resolves nothing when the pack is not installed', async () => {
    const packs = createPackVoices({ toolsDir, installed: async () => false })
    expect(await packs.list()).toEqual([])
    expect(await packs.path('pack-arlo')).toBeUndefined()
  })
})
