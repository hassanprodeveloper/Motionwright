import { ModuleManifest, platformKey } from '@shared/modules'
import type { Artifact } from '@shared/modules'
import browser from './manifests/browser.json'
import ffmpeg from './manifests/ffmpeg.json'
import ffprobe from './manifests/ffprobe.json'
import hyperframes from './manifests/hyperframes.json'
import kokoroVoices from './manifests/kokoro-voices.json'
import voicePack from './manifests/voice-pack.json'
import speechRuntime from './manifests/speech-runtime.json'
import whisperSmallEn from './manifests/whisper-small-en.json'
import { dictationManifests } from './dictation-manifests'

export type Resolved =
  | { kind: 'download'; artifact: Artifact }
  | { kind: 'bundled'; packageName: string; bin: string }
  | { kind: 'unavailable' }

/** Picks how a module is delivered on this machine (ADR 0006: macOS arm64/x64, Windows x64). */
export function resolveArtifact(m: ModuleManifest, platform: string, arch: string): Resolved {
  if (m.delivery.kind === 'bundled')
    return { kind: 'bundled', packageName: m.delivery.packageName, bin: m.delivery.bin }
  const key = platformKey(platform, arch)
  const artifact = key ? m.delivery.artifacts[key] : undefined
  return artifact ? { kind: 'download', artifact } : { kind: 'unavailable' }
}

/** Shipped manifests, validated at load. Add a module by adding a JSON file and listing it here. */
export function loadManifests(): ModuleManifest[] {
  const list = [
    ffmpeg,
    ffprobe,
    browser,
    hyperframes,
    speechRuntime,
    kokoroVoices,
    whisperSmallEn,
    voicePack,
    ...dictationManifests(),
  ].map((raw) => ModuleManifest.parse(raw))
  const ids = new Set<string>()
  for (const m of list) {
    if (ids.has(m.id)) throw new Error(`Duplicate module id: ${m.id}`)
    ids.add(m.id)
  }
  return list
}
