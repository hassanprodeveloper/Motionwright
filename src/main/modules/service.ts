import { existsSync } from 'node:fs'
import type { ModuleManifest, ModuleState, ModuleView } from '@shared/modules'
import type { Run } from '../claude/probe'
import { downloadFile } from './download'
import { checkHealth } from './health'
import type { Target } from './health'
import { installModule, totalBytes } from './pipeline'
import { resolveArtifact } from './registry'
import type { StateStore } from './state'

export type ModuleService = {
  list: () => Promise<ModuleView[]>
  install: (id: string) => Promise<ModuleView>
  cancel: (id: string) => void
  repair: (id: string) => Promise<ModuleView>
  recheckAll: () => Promise<ModuleView[]>
}

type Deps = {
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
  download?: typeof downloadFile
}

// Space needed while installing: the archive plus its extracted copy, with headroom.
const DISK_FACTOR = 3

export function createModuleService(deps: Deps): ModuleService {
  const views = new Map<string, ModuleView>()
  const aborts = new Map<string, AbortController>()
  const download = deps.download ?? downloadFile
  // Show the size of the file this machine will actually download.
  const sizeHere = (m: ModuleManifest): number => {
    const how = resolveArtifact(m, deps.platform, deps.arch)
    return how.kind === 'download' ? totalBytes(how.artifact) : m.sizeBytes
  }
  const manifest = (id: string): ModuleManifest => {
    const m = deps.manifests.find((x) => x.id === id)
    if (!m) throw new Error(`Unknown module: ${id}`)
    return m
  }

  const publish = (
    m: ModuleManifest,
    state: ModuleState,
    extra: Partial<ModuleView> = {},
  ): ModuleView => {
    const view: ModuleView = {
      id: m.id,
      name: m.name,
      purpose: m.purpose,
      version: m.version,
      license: m.license,
      required: m.required,
      sizeBytes: sizeHere(m),
      state,
      ...extra,
    }
    views.set(m.id, view)
    deps.onChange(view)
    return view
  }

  const targetFor = async (m: ModuleManifest): Promise<Target | undefined> => {
    const how = resolveArtifact(m, deps.platform, deps.arch)
    if (how.kind === 'bundled') return deps.bundledTarget(how.packageName, how.bin)
    const installed = (await deps.state.load()).installed[m.id]
    if (installed?.version === m.version && existsSync(installed.binPath))
      return { file: installed.binPath, args: [] }
    return undefined
  }

  const refresh = async (m: ModuleManifest): Promise<ModuleView> => {
    if (resolveArtifact(m, deps.platform, deps.arch).kind === 'unavailable')
      return publish(m, 'unavailable', { error: 'Not available on this machine' })
    const target = await targetFor(m)
    if (!target) return publish(m, 'missing')
    const health = m.health.fileOnly
      ? { ok: true as const }
      : await checkHealth(m, target, deps.run)
    return health.ok ? publish(m, 'ready') : publish(m, 'broken', { error: health.reason })
  }

  const install = async (id: string): Promise<ModuleView> => {
    const m = manifest(id)
    const how = resolveArtifact(m, deps.platform, deps.arch)
    if (how.kind !== 'download') return refresh(m)
    if (aborts.has(id)) return views.get(id) ?? publish(m, 'downloading')
    const { artifact } = how
    if ((await deps.freeDiskBytes()) < totalBytes(artifact) * DISK_FACTOR)
      return publish(m, 'missing', { error: 'Not enough free disk space' })
    const ctrl = new AbortController()
    aborts.set(id, ctrl)
    try {
      const binPath = await installModule({
        manifest: m,
        artifact,
        toolsDir: deps.toolsDir,
        download,
        run: deps.runLong ?? deps.run,
        signal: ctrl.signal,
        onProgress: (doneBytes, totalBytes) =>
          publish(m, 'downloading', { progress: { doneBytes, totalBytes } }),
        onInstalling: () => publish(m, 'installing'),
      })
      await deps.state.setInstalled(m.id, { version: m.version, binPath })
      return await refresh(m)
    } catch (error) {
      const cancelled = ctrl.signal.aborted
      return publish(
        m,
        cancelled ? 'missing' : 'broken',
        cancelled ? {} : { error: String(error instanceof Error ? error.message : error) },
      )
    } finally {
      aborts.delete(id)
    }
  }

  return {
    list: async () => (views.size ? [...views.values()] : Promise.all(deps.manifests.map(refresh))),
    install,
    cancel: (id) => aborts.get(id)?.abort(),
    repair: async (id) => {
      await deps.state.remove(id)
      return install(id)
    },
    recheckAll: () => Promise.all(deps.manifests.map(refresh)),
  }
}
