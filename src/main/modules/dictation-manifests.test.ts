import { describe, expect, it } from 'vitest'
import { PlatformKey } from '@shared/modules'
import { loadManifests } from './registry'
import { dictationModuleId } from './dictation-manifests'

const dictation = () => loadManifests().filter((m) => m.capability === 'dictation-model')

describe('dictation model manifests (spec 057)', () => {
  it('has one module per local model plus the Silero VAD', () => {
    expect(dictation().map((m) => m.id)).toEqual([
      'stt-parakeet-tdt-0-6b-v3-int8',
      'stt-parakeet-unified-en-0-6b',
      'stt-parakeet-tdt-0-6b-v2-int8',
      'stt-whisper-tiny',
      'stt-whisper-large-v3-turbo',
      'stt-sense-voice-zh-en-ja-ko-yue',
      'stt-nemotron-3-5-asr-streaming-0-6b',
      'stt-silero-vad-v6-2',
    ])
  })

  it('maps a model id to its module id', () => {
    expect(dictationModuleId('silero-vad-v6.2')).toBe('stt-silero-vad-v6-2')
  })

  it('pins the same file on every platform, as a plain file checked by existence', () => {
    for (const m of dictation()) {
      expect(m.health.fileOnly).toBe(true)
      expect(m.required).toBe(false)
      if (m.delivery.kind !== 'download') throw new Error('download expected')
      expect(Object.keys(m.delivery.artifacts).sort()).toEqual([...PlatformKey.options].sort())
      for (const a of Object.values(m.delivery.artifacts)) {
        expect(a.archive).toBe('none')
        expect(a.url).toMatch(/^https:\/\/huggingface\.co\/.+\/resolve\/[a-f0-9]{40}\//)
        expect(a.binPath).toMatch(/\.gguf$/)
        expect(a.sha256).toMatch(/^[a-f0-9]{64}$/)
      }
    }
  })
})
