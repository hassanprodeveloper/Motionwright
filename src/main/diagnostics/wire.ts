import { homedir } from 'node:os'
import { app, clipboard } from 'electron'
import { createDiagnosticsService, type DiagnosticsDeps } from './service'

/** Real-process wiring: app and runtime versions from Electron, the system clipboard from main. */
export function createRealDiagnostics(
  services: Pick<
    DiagnosticsDeps,
    'claude' | 'modules' | 'machine' | 'generations' | 'versions' | 'errors'
  >,
) {
  return createDiagnosticsService({
    ...services,
    env: {
      appVersion: app.getVersion(),
      electron: process.versions.electron ?? 'unknown',
      node: process.versions.node,
      chrome: process.versions.chrome ?? 'unknown',
      home: homedir(),
    },
    writeClipboard: (text) => clipboard.writeText(text),
  })
}
