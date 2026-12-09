import type { MachineInfo, ModuleView } from '@shared/modules'
import type { ClaudeService } from '../claude/service'
import type { GenerationStore } from '../generations/store'
import type { ModuleService } from '../modules/service'
import type { VersionStore } from '../versions/store'
import { collectDiagnostics } from './collect'
import type { ErrorLog } from './error-log'

export type DiagnosticsService = {
  copy: () => Promise<{ text: string; copied: boolean }>
}

export type DiagnosticsDeps = {
  claude: Pick<ClaudeService, 'getStatus'>
  modules: Pick<ModuleService, 'list'>
  machine: () => Promise<MachineInfo>
  generations: Pick<GenerationStore, 'list'>
  versions: Pick<VersionStore, 'list'>
  errors: ErrorLog
  /** Facts about the running app; real values come from `wire.ts`. */
  env: {
    appVersion: string
    electron: string
    node: string
    chrome: string
    home: string
  }
  writeClipboard: (text: string) => void
}

/** Builds the redacted text from the live services and copies it (spec 018). */
export function createDiagnosticsService(deps: DiagnosticsDeps): DiagnosticsService {
  return {
    copy: async () => {
      const [status, modules, machine, generations] = await Promise.all([
        deps.claude.getStatus(),
        deps.modules.list(),
        deps.machine(),
        deps.generations.list(),
      ])
      const counts = await Promise.all(generations.map((g) => deps.versions.list(g.id)))
      const text = collectDiagnostics({
        ...deps.env,
        os: machine.os,
        arch: machine.arch,
        ramBytes: machine.ramBytes,
        freeDiskBytes: machine.freeDiskBytes,
        modules: modules.map(moduleLine),
        claudeState: status.state,
        generationCount: generations.length,
        versionCount: counts.reduce((sum, list) => sum + list.length, 0),
        errorLines: deps.errors.lines(),
        privateStrings: generations.map((g) => g.title),
      })
      try {
        deps.writeClipboard(text)
        return { text, copied: true }
      } catch {
        return { text, copied: false }
      }
    },
  }
}

const moduleLine = (m: ModuleView) => ({
  id: m.id,
  version: m.version,
  state: m.state,
  ...(m.error ? { error: m.error } : {}),
})
