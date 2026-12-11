// Adapted from Orca src/main/speech/stt-worker-paths.ts (MIT, © 2026 Lovecast Inc.).
import { createRequire } from 'node:module'
import { basename, dirname, join } from 'node:path'
import { app } from 'electron'
import { resolveBundledPath } from '../modules/bundled-path'
import { hasSpeechEnginePackage, withStoreFolders } from './speech-recognizer-package'

/** The renderer maps `voice_model_not_ready:` to model setup, including hosts with no recognizer. */
export const LOCAL_SPEECH_UNAVAILABLE_ERROR = 'voice_model_not_ready:unavailable'

/** The worker is a second main entry (`electron.vite.config.ts`), built beside the main bundle. */
export function getSttWorkerPath(): string {
  // A shared chunk sees `out/main/chunks` as its folder; the entry sits one level up.
  const dir =
    basename(import.meta.dirname) === 'chunks' ? dirname(import.meta.dirname) : import.meta.dirname
  return join(dir, 'stt-worker.js')
}

function speechNodeModulesDirCandidates(): string[] {
  // Packaged: the engine is unpacked from app.asar so koffi can load its native library (ADR 0026).
  if (app.isPackaged) return [resolveBundledPath(app.getAppPath(), 'node_modules')]
  return withStoreFolders(createRequire(import.meta.url).resolve.paths('transcribe-cpp') ?? [])
}

// The app's engine packages don't change while it runs, so they are looked up once.
let speechEngineModulesDir: string | null | undefined

/** The node_modules directory holding transcribe-cpp, or null when this machine has no build of it. */
export function getSpeechEngineModulesDir(): string | null {
  if (speechEngineModulesDir === undefined) {
    speechEngineModulesDir =
      speechNodeModulesDirCandidates().find((dir) => hasSpeechEnginePackage(dir)) ?? null
  }
  return speechEngineModulesDir
}

export function hasLocalSpeechRecognizer(): boolean {
  return getSpeechEngineModulesDir() !== null
}
