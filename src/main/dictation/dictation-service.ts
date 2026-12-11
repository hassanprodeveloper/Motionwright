// Adapted from the desktop handlers of Orca src/main/ipc/speech.ts (MIT, © 2026 Lovecast Inc.).
import type { MessagePortMain } from 'electron'
import { dictationTermsFor } from '@shared/dictation/dictionary'
import { dictationTextSettingsFor } from '@shared/dictation/cleanup'
import type { SpeechModelManifest } from '@shared/dictation/types'
import type { MicPermission, SpeechModelState } from '@shared/ipc/harness/contract-dictation'
import type { AppSettingsService } from '../boot/app-settings'
import type { Push } from '../harness/events'
import type { AudioPorts } from './audio-port'
import { SPEECH_MODEL_CATALOG } from './catalog/models'
import { MIC_DENIED_ERROR, type MicAccess } from './mic-permission'
import { deleteLocalSpeechModel } from './speech-model-deletion'
import type { SpeechModels } from './speech-models'
import { getSupportedSpeechModels } from './speech-platform-support'
import type { SttEvent, SttService } from './stt-service'

type Stt = Pick<
  SttService,
  'startDictation' | 'feedAudio' | 'attachAudioPort' | 'stopDictation' | 'prepareModelForDeletion'
>

export type DictationServiceDeps = {
  stt: Stt
  models: SpeechModels
  settings: Pick<AppSettingsService, 'current' | 'update'>
  push: Push
  ports: AudioPorts
  mic: MicAccess
}

export type DictationService = {
  catalog: () => SpeechModelManifest[]
  modelStates: () => Promise<SpeechModelState[]>
  downloadModel: (modelId: string) => Promise<void>
  cancelDownload: (modelId: string) => void
  deleteModel: (modelId: string) => Promise<void>
  micPermission: () => Promise<MicPermission>
  start: (input: { sessionId: string; modelId: string }) => Promise<{ directAudio: boolean }>
  feed: (input: { sessionId: string; samples: Uint8Array; sampleRate: number }) => boolean
  stop: (sessionId: string) => Promise<void>
  cancel: (sessionId: string) => Promise<void>
  /** The renderer went away: drop every session's audio and any waiting port. */
  discardAll: () => Promise<void>
}

/** IPC bytes carry Float32 PCM; a view over an unaligned buffer is copied first. */
export function samplesFromBytes(bytes: Uint8Array): Float32Array {
  const aligned = bytes.byteOffset % 4 === 0 ? bytes : bytes.slice()
  return new Float32Array(aligned.buffer, aligned.byteOffset, Math.floor(aligned.byteLength / 4))
}

export function createDictationService(deps: DictationServiceDeps): DictationService {
  const { stt, models, settings, push, ports, mic } = deps
  const live = new Set<string>()

  const sinkFor = (sessionId: string, onReady: () => void) => (msg: SttEvent) => {
    switch (msg.type) {
      case 'ready':
        onReady()
        push('dictation:event', { type: 'ready', sessionId })
        break
      case 'partial':
        push('dictation:event', { type: 'partial', sessionId, text: msg.text ?? '' })
        break
      case 'final':
        push('dictation:event', { type: 'final', sessionId, text: msg.text ?? '' })
        break
      case 'speech-pending':
        push('dictation:event', { type: 'pending', sessionId, pending: msg.pending })
        break
      case 'stopped':
        live.delete(sessionId)
        push('dictation:event', { type: 'stopped', sessionId })
        break
      case 'error':
        push('dictation:event', { type: 'error', sessionId, error: msg.error ?? '' })
        void stt.stopDictation(sessionId).catch(() => undefined)
        break
    }
  }

  const start: DictationService['start'] = async ({ sessionId, modelId }) => {
    const port: MessagePortMain | undefined = ports.take(sessionId)
    let directAudio = false
    try {
      if ((await mic.request()).status === 'denied') throw new Error(MIC_DENIED_ERROR)
      let ready = false
      const dictation = settings.current().dictation
      live.add(sessionId)
      await stt.startDictation(
        modelId,
        sinkFor(sessionId, () => (ready = true)),
        dictationTermsFor(dictation, undefined),
        sessionId,
        dictationTextSettingsFor(dictation),
      )
      // Coalesced starts install no sink; only an accepted start takes the port.
      if (ready && port) directAudio = stt.attachAudioPort(sessionId, port)
      return { directAudio }
    } catch (error) {
      live.delete(sessionId)
      throw error
    } finally {
      if (!directAudio) port?.close()
    }
  }

  const stopWith = (discard: boolean) => async (sessionId: string) => {
    await stt.stopDictation(sessionId, { discard })
  }

  return {
    catalog: () => getSupportedSpeechModels(SPEECH_MODEL_CATALOG),
    modelStates: () => models.getModelStates(),
    downloadModel: (modelId) => models.downloadModel(modelId),
    cancelDownload: (modelId) => models.cancelDownload(modelId),
    deleteModel: (modelId) => deleteLocalSpeechModel({ settings, models, stt, modelId }),
    micPermission: () => mic.request(),
    start,
    // Preload sends bytes because contextBridge and IPC can zero Float32Array data.
    feed: ({ sessionId, samples, sampleRate }) =>
      stt.feedAudio(samplesFromBytes(samples), sampleRate, sessionId),
    stop: stopWith(false),
    cancel: stopWith(true),
    discardAll: async () => {
      ports.closeAll()
      await Promise.all(
        [...live].map((id) => stt.stopDictation(id, { discard: true }).catch(() => undefined)),
      )
      live.clear()
    },
  }
}
