// Adapted from Orca src/shared/speech/native-recognizer/speech-recognizer-package.ts (MIT, © 2026 Lovecast Inc.).
import { existsSync, realpathSync } from 'node:fs'
import { dirname, join } from 'node:path'

/**
 * One transcribe-cpp native package per supported machine (ADR 0026). Intel Macs run on the CPU: its x64
 * build has no GPU backend.
 */
export const TRANSCRIBE_CPP_PACKAGES: Readonly<Record<string, string>> = {
  'darwin-arm64': '@transcribe-cpp/darwin-arm64-metal',
  'darwin-x64': '@transcribe-cpp/darwin-x64-cpu',
  'win32-x64': '@transcribe-cpp/win32-x64-cpu-vulkan',
}

/** Whether `nodeModulesDir` holds transcribe-cpp and this host's native package for it. */
export function hasSpeechEnginePackage(
  nodeModulesDir: string,
  platform: string = process.platform,
  arch: string = process.arch,
): boolean {
  const native = TRANSCRIBE_CPP_PACKAGES[`${platform}-${arch}`]
  return (
    native !== undefined &&
    existsSync(join(nodeModulesDir, 'transcribe-cpp', 'package.json')) &&
    existsSync(join(nodeModulesDir, ...native.split('/'), 'contract.json'))
  )
}

/**
 * `node_modules` folders to look in: each given one, plus where its `transcribe-cpp` really lives. pnpm links
 * the package from its store, and the native package sits beside it there, not in the app's folder.
 */
export function withStoreFolders(nodeModulesDirs: readonly string[]): string[] {
  return nodeModulesDirs.flatMap((dir) => {
    try {
      return [dir, dirname(realpathSync(join(dir, 'transcribe-cpp')))]
    } catch {
      return [dir]
    }
  })
}
