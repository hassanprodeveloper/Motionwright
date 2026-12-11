import { describe, expect, it, vi } from 'vitest'
import type { ModuleView } from '@shared/modules'
import { createSpeechModels, speechStateFromModule } from './speech-models'

const view = (state: ModuleView['state'], extra: Partial<ModuleView> = {}): ModuleView => ({
  id: 'stt-whisper-tiny',
  name: 'Whisper Tiny',
  purpose: '',
  version: '1.0.0',
  license: 'MIT',
  required: false,
  sizeBytes: 100,
  state,
  ...extra,
})

describe('speechStateFromModule', () => {
  it('maps module states to speech model states', () => {
    expect(speechStateFromModule('whisper-tiny', undefined).status).toBe('not-downloaded')
    expect(speechStateFromModule('whisper-tiny', view('missing')).status).toBe('not-downloaded')
    expect(speechStateFromModule('whisper-tiny', view('ready')).status).toBe('ready')
    expect(speechStateFromModule('whisper-tiny', view('installing')).status).toBe('extracting')
    expect(speechStateFromModule('whisper-tiny', view('unavailable')).status).toBe('not-downloaded')
  })

  it('reports download progress from 0 to 1', () => {
    const state = speechStateFromModule(
      'whisper-tiny',
      view('downloading', { progress: { doneBytes: 25, totalBytes: 100 } }),
    )
    expect(state).toEqual({ id: 'whisper-tiny', status: 'downloading', progress: 0.25 })
  })

  it('reports a failed or refused install as an error with its reason', () => {
    expect(speechStateFromModule('a', view('broken', { error: 'hash mismatch' }))).toMatchObject({
      status: 'error',
      error: 'hash mismatch',
    })
    expect(
      speechStateFromModule('a', view('missing', { error: 'Not enough free disk space' })).status,
    ).toBe('error')
  })
})

describe('createSpeechModels', () => {
  const setup = (installed: ModuleView) => {
    const changes = new Set<(v: ModuleView) => void>()
    const modules = {
      list: vi.fn(async () => [installed]),
      install: vi.fn(async () => installed),
      cancel: vi.fn(),
      remove: vi.fn(async () => view('missing')),
    }
    const models = createSpeechModels({
      modules,
      toolsDir: '/tools',
      moduleChanges: (l) => {
        changes.add(l)
        return () => void changes.delete(l)
      },
    })
    return { models, modules, changes }
  }

  it('lists the local models and the Silero VAD, by speech model id', async () => {
    const { models } = setup(view('ready'))
    const states = await models.getModelStates()
    expect(states.map((s) => s.id)).toContain('silero-vad-v6.2')
    expect(states.find((s) => s.id === 'whisper-tiny')?.status).toBe('ready')
    expect(states.find((s) => s.id === 'whisper-large-v3-turbo')?.status).toBe('not-downloaded')
  })

  it('finds a model in its module folder and refuses unknown ids', async () => {
    const { models } = setup(view('ready'))
    expect(models.getModelDir('silero-vad-v6.2')).toBe('/tools/stt-silero-vad-v6-2/1.0.0')
    await expect(models.getModelState('nope')).rejects.toThrow('Unknown model')
  })

  it('throws when a download ends in an error, and passes cancel and delete to the module', async () => {
    const { models, modules } = setup(view('broken', { error: 'offline' }))
    await expect(models.downloadModel('whisper-tiny')).rejects.toThrow('offline')
    models.cancelDownload('whisper-tiny')
    await models.deleteModel('whisper-tiny')
    expect(modules.cancel).toHaveBeenCalledWith('stt-whisper-tiny')
    expect(modules.remove).toHaveBeenCalledWith('stt-whisper-tiny')
  })

  it('forwards module changes of speech models only', () => {
    const { models, changes } = setup(view('ready'))
    const seen: string[] = []
    models.onChange((s) => seen.push(`${s.id}:${s.status}`))
    for (const l of changes) {
      l(view('downloading', { progress: { doneBytes: 1, totalBytes: 2 } }))
      l(view('ready', { id: 'ffmpeg' }))
    }
    expect(seen).toEqual(['whisper-tiny:downloading'])
  })
})
