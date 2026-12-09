import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { VOICE_SAMPLES } from '@shared/voice-samples'
import { voicePackDir } from '../../voices/pack'
import { createStateStore } from '../../modules/state'
import { createVoicesService } from '../../voices/service'
import { makeZip } from '../../voices/zip-fixture'
import { voicesHandlers } from './voices'

describe('voices:importPack', () => {
  it('imports, re-checks the modules and returns the count', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-vh-'))
    const toolsDir = join(dir, 'tools')
    const zip = join(dir, 'p.zip')
    await makeZip(zip, { 'details.md': '#', [VOICE_SAMPLES[0]!.file]: 'x' })
    const recheckAll = vi.fn(async () => [])
    const handlers = voicesHandlers(
      createVoicesService({ toolsDir, state: createStateStore(toolsDir), modules: { recheckAll } }),
    )
    expect(await handlers['voices:importPack']({ path: zip })).toEqual({ imported: 1 })
    expect(recheckAll).toHaveBeenCalledOnce()
  })
})

describe('voices:list and voices:sampleUrl', () => {
  const setup = async () => {
    const toolsDir = await mkdtemp(join(tmpdir(), 'mw-vl-'))
    const handlers = voicesHandlers(
      createVoicesService({
        toolsDir,
        state: createStateStore(toolsDir),
        modules: { recheckAll: async () => [] },
      }),
    )
    return { toolsDir, handlers }
  }
  const first = VOICE_SAMPLES[0]!

  it('lists all 70 samples with the pack not installed and no uploads', async () => {
    const { handlers } = await setup()
    const out = await handlers['voices:list']()
    expect(out).toMatchObject({ packInstalled: false, uploads: [] })
    expect(out.samples).toHaveLength(VOICE_SAMPLES.length)
    expect(await handlers['voices:sampleUrl']({ id: first.id })).toEqual({ missing: true })
  })

  it('reports installed and gives a URL once the pack files exist', async () => {
    const { toolsDir, handlers } = await setup()
    await mkdir(voicePackDir(toolsDir), { recursive: true })
    await writeFile(join(voicePackDir(toolsDir), 'details.md'), '#')
    await writeFile(join(voicePackDir(toolsDir), first.file), 'x')
    expect((await handlers['voices:list']()).packInstalled).toBe(true)
    expect(await handlers['voices:sampleUrl']({ id: first.id })).toEqual({
      url: `app-media://voice-sample/${first.id}`,
    })
    await rm(join(voicePackDir(toolsDir), first.file))
    expect(await handlers['voices:sampleUrl']({ id: first.id })).toEqual({ missing: true })
  })

  it('rejects an id that is not in the catalogue', async () => {
    const { handlers } = await setup()
    await expect(handlers['voices:sampleUrl']({ id: '../x' })).rejects.toThrow()
  })
})
