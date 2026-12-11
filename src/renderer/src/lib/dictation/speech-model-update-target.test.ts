import { describe, expect, it } from 'vitest'
import type { SpeechModelManifest } from '@shared/dictation/types'
import type { SpeechModelState } from '@shared/ipc/harness/contract-dictation'
import { findSpeechModelUpdateTarget } from './speech-model-update-target'

const manifest = (id: string, extra: Partial<SpeechModelManifest> = {}): SpeechModelManifest => ({
  id,
  label: id,
  description: '',
  type: 'transducer',
  provider: 'local',
  language: 'en',
  languages: ['en'],
  sampleRate: 16000,
  streaming: false,
  ...extra,
})
const state = (id: string, status: SpeechModelState['status']): SpeechModelState => ({ id, status })
const voice = { enabled: true, sttModel: 'new' }

describe('findSpeechModelUpdateTarget', () => {
  it('needs nothing when the selected model is ready', () => {
    expect(
      findSpeechModelUpdateTarget(voice, [manifest('new')], [state('new', 'ready')]),
    ).toBeNull()
  })

  it('offers the selected local model when it is not on disk or still downloading', () => {
    const catalog = [manifest('new')]
    expect(findSpeechModelUpdateTarget(voice, catalog, [state('new', 'not-downloaded')])).toEqual({
      model: catalog[0],
    })
    expect(findSpeechModelUpdateTarget(voice, catalog, [state('new', 'downloading')])).toEqual({
      model: catalog[0],
    })
  })

  it('names the retired model it replaced when that one is still on disk', () => {
    const catalog = [manifest('new'), manifest('old', { replacedBy: 'new' })]
    const target = findSpeechModelUpdateTarget(voice, catalog, [
      state('new', 'not-downloaded'),
      state('old', 'ready'),
    ])
    expect(target?.retired?.id).toBe('old')
  })

  it('skips voice off, cloud and unknown models', () => {
    const catalog = [manifest('new', { provider: 'openai' })]
    expect(findSpeechModelUpdateTarget(voice, catalog, [])).toBeNull()
    expect(
      findSpeechModelUpdateTarget({ ...voice, enabled: false }, [manifest('new')], []),
    ).toBeNull()
    expect(
      findSpeechModelUpdateTarget({ ...voice, sttModel: 'zzz' }, [manifest('new')], []),
    ).toBeNull()
  })
})
