import { join } from 'node:path'
import { platformKey } from '@shared/modules'
import manifest from '../../../../modules/manifests/voice-engine.json'

export type EnginePaths = { python: string; weightsDir: string }

/** Where the voice-engine module keeps its Python and its weights, inside `<tools>/voice-engine/<version>`. */
export function enginePaths(
  moduleDir: string,
  platform = process.platform,
  arch = process.arch,
): EnginePaths | undefined {
  const key = platformKey(platform, arch)
  const artifact = key
    ? (manifest.delivery.artifacts as Record<string, { binPath: string }>)[key]
    : undefined
  return artifact
    ? { python: join(moduleDir, artifact.binPath), weightsDir: join(moduleDir, 'weights') }
    : undefined
}

export const VOICE_ENGINE_ID = manifest.id
export const VOICE_ENGINE_VERSION = manifest.version
export const VOICE_ENGINE_SIZE_BYTES = manifest.sizeBytes
