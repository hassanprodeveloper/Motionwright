import type { ModuleManifest, ModuleView } from '@shared/modules'
import type { Run } from '../claude/probe'
import type { downloadFile } from './download'
import type { Target } from './health'
import type { StateStore } from './state'

export type ModuleService = {
  list: () => Promise<ModuleView[]>
  install: (id: string) => Promise<ModuleView>
  cancel: (id: string) => void
  repair: (id: string) => Promise<ModuleView>
  /** Deletes a downloaded module's files and state entry (spec 016). Refused for bundled modules and while a job runs. */
  remove: (id: string) => Promise<ModuleView>
  recheckAll: () => Promise<ModuleView[]>
  /**
   * What a tool runs: the installed binary, or for a bundled script (HyperFrames) the script path; undefined
   * when the module is not installed. Feeds `ToolContext.modulePath` and the pack requirements.
   */
  pathOf: (id: string) => Promise<string | undefined>
}

export type Deps = {
  manifests: ModuleManifest[]
  toolsDir: string
  platform: string
  arch: string
  state: StateStore
  run: Run
  /** For long jobs such as the pip install; defaults to `run`. */
  runLong?: Run
  freeDiskBytes: () => Promise<number>
  /** Absolute script path of a bundled package, run with the app's own Node. */
  bundledTarget: (packageName: string, bin: string) => Target
  onChange: (view: ModuleView) => void
  /** True while a running job may be using a module (a turn or render is busy). */
  inUse?: () => Promise<boolean>
  download?: typeof downloadFile
}
