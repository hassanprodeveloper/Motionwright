import { access } from 'node:fs/promises'
import { join } from 'node:path'
import { VOICE_SAMPLES, type VoiceSample } from '@shared/voice-samples'
import { VOICE_PACK_BIN, voicePackDir } from './pack'

/** True once the voice pack's anchor file is in the tools folder. */
export const isPackInstalled = (toolsDir: string): Promise<boolean> =>
  access(join(voicePackDir(toolsDir), VOICE_PACK_BIN)).then(
    () => true,
    () => false,
  )

/** The sample voices a user can choose now: the whole catalogue with the pack, none without. */
export async function installedSamples(toolsDir: string): Promise<VoiceSample[]> {
  return (await isPackInstalled(toolsDir)) ? [...VOICE_SAMPLES] : []
}
