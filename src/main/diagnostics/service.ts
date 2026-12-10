import type { MachineInfo, ModuleView } from '@shared/modules'
import type { ClaudeService } from '../claude/service'
import type { ModuleService } from '../modules/service'
import { collectDiagnostics } from './collect'
import type { ErrorLog } from './error-log'

export type DiagnosticsService = {
  copy: () => Promise<{ text: string; copied: boolean }>
}

export type DiagnosticsDeps = {
  claude: Pick<ClaudeService, 'getStatus'>
  modules: Pick<ModuleService, 'list'>
  machine: () => Promise<MachineInfo>
  errors: ErrorLog
  /** How many chats and outputs the app holds, for the report. */
  counts: () => Promise<{ sessions: number; outputs: number }>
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
      const [status, modules, machine, counts] = await Promise.all([
        deps.claude.getStatus(),
        deps.modules.list(),
        deps.machine(),
        deps.counts().catch(() => ({ sessions: 0, outputs: 0 })),
      ])
      const text = collectDiagnostics({
        ...deps.env,
        os: machine.os,
        arch: machine.arch,
        ramBytes: machine.ramBytes,
        freeDiskBytes: machine.freeDiskBytes,
        modules: modules.map(moduleLine),
        claudeState: status.state,
        sessionCount: counts.sessions,
        outputCount: counts.outputs,
        errorLines: deps.errors.lines(),
        privateStrings: [],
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
