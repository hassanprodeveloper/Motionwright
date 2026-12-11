import { existsSync } from 'node:fs'
import { readdir, rm } from 'node:fs/promises'
import { join } from 'node:path'
import type { ModuleManifest, ModuleState, ModuleView } from '@shared/modules'
import { downloadFile } from './download'
import { checkHealth } from './health'
import type { Target } from './health'
import { installModule, totalBytes } from './pipeline'
import { resolveArtifact } from './registry'
import type { Deps, ModuleService } from './types'

export type { ModuleService }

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
      capability: m.capability,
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
    remove: async (id) => {
      const m = manifest(id)
      if (resolveArtifact(m, deps.platform, deps.arch).kind === 'bundled')
        throw new Error(`${m.name} is built in and cannot be removed.`)
      if (aborts.has(id)) throw new Error(`${m.name} is being installed. Cancel it first.`)
      if (await deps.inUse?.())
        throw new Error('Wait for the running job to finish before removing a tool.')
      await rm(join(deps.toolsDir, id), { recursive: true, force: true })
      const leftovers = await readdir(join(deps.toolsDir, '_downloads')).catch(() => [] as string[])
      for (const name of leftovers.filter((n) => n.startsWith(`${id}-`)))
        await rm(join(deps.toolsDir, '_downloads', name), { recursive: true, force: true })
      await deps.state.remove(id)
      return refresh(m)
    },
    recheckAll: () => Promise.all(deps.manifests.map(refresh)),
    pathOf: async (id) => {
      const m = deps.manifests.find((x) => x.id === id)
      const target = m ? await targetFor(m) : undefined
      return target ? (target.args[0] ?? target.file) : undefined
    },
  }
}
