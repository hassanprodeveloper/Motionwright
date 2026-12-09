import type { DiagnosticsService } from '../../diagnostics/service'
import type { IpcHandlers } from '../register'

export const diagnosticsHandlers = (
  diagnostics: DiagnosticsService,
): Pick<IpcHandlers, 'diagnostics:copy'> => ({
  'diagnostics:copy': () => diagnostics.copy(),
})
