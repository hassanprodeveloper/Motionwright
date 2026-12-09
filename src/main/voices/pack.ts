import { join } from 'node:path'
import { findVoiceSample } from '@shared/voice-samples'
import voicePack from '../modules/manifests/voice-pack.json'

export const VOICE_PACK_ID = voicePack.id
export const VOICE_PACK_VERSION = voicePack.version
/** The pack's anchor file: present once the pack is installed (the manifest health checks it). */
export const VOICE_PACK_BIN = voicePack.delivery.artifacts['darwin-arm64'].binPath

/** Where the installed samples live: `<tools>/voice-pack/<version>` (same place the module installer unpacks to). */
export const voicePackDir = (toolsDir: string): string =>
  join(toolsDir, VOICE_PACK_ID, VOICE_PACK_VERSION)

/** Path of a catalogue sample, or undefined for an id that is not in the catalogue (never built from user paths). */
export function samplePath(toolsDir: string, id: string): string | undefined {
  const sample = findVoiceSample(id)
  return sample ? join(voicePackDir(toolsDir), sample.file) : undefined
}
