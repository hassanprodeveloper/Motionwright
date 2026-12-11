import { net, powerMonitor } from 'electron'
import type { SystemPort } from '../harness/system'

/** Electron's view of the network and of sleep and wake (spec 054 AC-16, AC-16b). */
export const electronSystem: SystemPort = {
  isOnline: () => net.isOnline(),
  onWake: (listener) => {
    powerMonitor.on('resume', listener)
    return () => void powerMonitor.off('resume', listener)
  },
}
