import type { VoiceoverService } from '../../voiceover/service'
import type { IpcHandlers } from '../register'

export const voiceoverHandlers = (
  voiceover: VoiceoverService,
): Pick<IpcHandlers, 'voiceover:list' | 'voiceover:refresh' | 'voiceover:cancel'> => ({
  'voiceover:list': () => voiceover.list(),
  'voiceover:refresh': ({ id }) => voiceover.refresh(id),
  'voiceover:cancel': ({ id }) => voiceover.cancel(id),
})
