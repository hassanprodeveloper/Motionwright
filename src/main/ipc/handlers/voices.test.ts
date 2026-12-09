import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { VOICE_SAMPLES } from '@shared/voice-samples'
import { voicePackDir } from '../../voices/pack'
import { createStateStore } from '../../modules/state'
import { createSettingsStore } from '../../settings/store'
import type { OwnVoices } from '../../voices/own'
import { createVoicesService } from '../../voices/service'
import { makeZip } from '../../voices/zip-fixture'
import { voicesHandlers } from './voices'

const noOwn: OwnVoices = {
  pick: async () => undefined,
  list: async () => [],
  add: async () => Promise.reject(new Error('unused')),
  addRecording: async () => Promise.reject(new Error('unused')),
  rename: async () => Promise.reject(new Error('unused')),
  remove: async () => undefined,
}

describe('voices:importPack', () => {
  it('imports, re-checks the modules and returns the count', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-vh-'))
    const toolsDir = join(dir, 'tools')
    const zip = join(dir, 'p.zip')
    await makeZip(zip, { 'details.md': '#', [VOICE_SAMPLES[0]!.file]: 'x' })
    const recheckAll = vi.fn(async () => [])
    const handlers = voicesHandlers(
      createVoicesService({ toolsDir, state: createStateStore(toolsDir), modules: { recheckAll } }),
      createSettingsStore(dir),
      noOwn,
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
      createSettingsStore(toolsDir),
      noOwn,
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

describe('voices:pickPack', () => {
  const make = async (pickFile: () => Promise<string | undefined>) => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-vp-'))
    const toolsDir = join(dir, 'tools')
    const recheckAll = vi.fn(async () => [])
    const handlers = voicesHandlers(
      createVoicesService({
        toolsDir,
        state: createStateStore(toolsDir),
        modules: { recheckAll },
        pickFile,
      }),
      createSettingsStore(dir),
      noOwn,
    )
    return { dir, handlers, recheckAll }
  }

  it('returns null and installs nothing when the user cancels the file dialog', async () => {
    const { handlers, recheckAll } = await make(async () => undefined)
    expect(await handlers['voices:pickPack']()).toBeNull()
    expect(recheckAll).not.toHaveBeenCalled()
  })

  it('imports the file the user picked', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-vz-'))
    const zip = join(dir, 'p.zip')
    await makeZip(zip, { 'details.md': '#', [VOICE_SAMPLES[0]!.file]: 'x' })
    const { handlers, recheckAll } = await make(async () => zip)
    expect(await handlers['voices:pickPack']()).toEqual({ imported: 1 })
    expect(recheckAll).toHaveBeenCalledOnce()
  })

  it('rejects a file that is not a valid pack', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-vz-'))
    const bad = join(dir, 'x.zip')
    await writeFile(bad, 'not a zip')
    const { handlers } = await make(async () => bad)
    await expect(handlers['voices:pickPack']()).rejects.toThrow(/not a valid voice pack/)
  })
})

describe('settings:setVoicePackSkipped', () => {
  it('saves the choice and returns the settings; skipping can be undone', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-vs-'))
    const settings = createSettingsStore(dir)
    const handlers = voicesHandlers(
      createVoicesService({
        toolsDir: dir,
        state: createStateStore(dir),
        modules: { recheckAll: async () => [] },
      }),
      settings,
      noOwn,
    )
    expect((await handlers['settings:setVoicePackSkipped']({ skipped: true })).voicePack).toEqual({
      skipped: true,
    })
    expect((await settings.load()).voicePack.skipped).toBe(true)
    expect(
      (await handlers['settings:setVoicePackSkipped']({ skipped: false })).voicePack.skipped,
    ).toBe(false)
  })
})

describe('own voices over IPC', () => {
  it('lists the uploads and passes add, rename, delete and pick to the own-voices service', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-vo-'))
    const up = { id: crypto.randomUUID(), name: 'Me', seconds: 9, createdAt: 'now' }
    const own: OwnVoices = {
      pick: async () => '/clip.wav',
      list: async () => [up],
      add: vi.fn(async () => up),
      addRecording: vi.fn(async () => up),
      rename: vi.fn(async (_id: string, name: string) => ({ ...up, name })),
      remove: vi.fn(async () => undefined),
    }
    const handlers = voicesHandlers(
      createVoicesService({
        toolsDir: dir,
        state: createStateStore(dir),
        modules: { recheckAll: async () => [] },
      }),
      createSettingsStore(dir),
      own,
    )
    expect((await handlers['voices:list']()).uploads).toEqual([up])
    expect(await handlers['voices:pickOwn']()).toBe('/clip.wav')
    expect(await handlers['voices:addOwn']({ path: '/clip.wav', rightsConfirmed: true })).toEqual(
      up,
    )
    const data = new Uint8Array(50)
    expect(await handlers['voices:addOwnFromRecording']({ data, rightsConfirmed: true })).toEqual(
      up,
    )
    expect(own.addRecording).toHaveBeenCalledWith({ data, rightsConfirmed: true })
    expect((await handlers['voices:renameOwn']({ id: up.id, name: 'Bo' })).name).toBe('Bo')
    await handlers['voices:deleteOwn']({ id: up.id })
    expect(own.remove).toHaveBeenCalledWith(up.id)
  })
})
