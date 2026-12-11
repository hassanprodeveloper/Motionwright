import { statfs } from 'node:fs/promises'
import { totalmem } from 'node:os'
import { join } from 'node:path'
import { app } from 'electron'
import { z } from 'zod'
import type { ModuleView } from '@shared/modules'
import { createRun } from '../claude/probe'
import { sendEvent } from '../claude/wire'
import { detectMachine } from '../machine/detect'
import { resolveBundledPath } from './bundled-path'
import { loadManifests } from './registry'
import { createModuleService } from './service'
import { pickPackFile } from '../voices/pick'
import { createRealOwnVoices } from '../voices/own-wire'
import { createVoicesService } from '../voices/service'
import { createStateStore } from './state'

const Gpu = z.object({ gpuDevice: z.array(z.object({ deviceString: z.string().optional() })) })

/** Real-process wiring of the module service and machine detection. */
export function createRealModules(
  inUse?: () => Promise<boolean>,
  /** Also told of every module change (the speech models follow their modules). */
  onModuleChange?: (view: ModuleView) => void,
) {
  const toolsDir = join(app.getPath('userData'), 'tools')
  const machine = () =>
    detectMachine({
      platform: process.platform,
      arch: process.arch,
      totalmem,
      freeDiskBytes: async () => {
        const s = await statfs(app.getPath('userData'))
        return s.bavail * s.bsize
      },
      gpuName: async () => {
        const info = Gpu.safeParse(await app.getGPUInfo('basic'))
        return info.success ? info.data.gpuDevice[0]?.deviceString : undefined
      },
    })
  const state = createStateStore(toolsDir)
  const modules = createModuleService({
    manifests: loadManifests(),
    toolsDir,
    platform: process.platform,
    arch: process.arch,
    state,
    // Bundled tools run on the app's own Node, so users need no Node install.
    run: createRun(15_000, { ELECTRON_RUN_AS_NODE: '1' }),
    runLong: createRun(600_000), // pip installing the speech packages
    freeDiskBytes: async () => (await machine()).freeDiskBytes,
    bundledTarget: (packageName, bin) => ({
      file: process.execPath,
      args: [resolveBundledPath(app.getAppPath(), 'node_modules', packageName, bin)],
    }),
    onChange: (view) => {
      sendEvent('modules:changed', view)
      onModuleChange?.(view)
    },
    inUse,
  })
  const { store: ownStore, own: ownVoices } = createRealOwnVoices(
    join(app.getPath('userData'), 'data'),
    modules,
  )
  const voices = createVoicesService({
    toolsDir,
    state,
    modules,
    pickFile: pickPackFile,
    own: ownStore,
  })
  return { modules, machine, voices, ownVoices, ownStore, toolsDir }
}
