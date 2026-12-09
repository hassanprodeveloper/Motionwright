import { execFile } from 'node:child_process'
import { access, mkdir, mkdtemp, writeFile, copyFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ModuleManifest, ModuleView } from '@shared/modules'
import { createRun } from '../claude/probe'
import { createModuleService } from './service'
import { createStateStore } from './state'

const posix = process.platform === 'win32' ? describe.skip : describe
let dir: string
let zip: string

const manifest = (over: Partial<ModuleManifest> = {}): ModuleManifest => ({
  id: 'tool',
  name: 'Tool',
  capability: 'c',
  purpose: '',
  version: '1.2.3',
  license: 'MIT',
  source: 'https://e.com',
  required: true,
  sizeBytes: 10,
  delivery: {
    kind: 'download',
    artifacts: {
      'darwin-arm64': {
        url: 'https://e.com/t.zip',
        sha256: 'a'.repeat(64),
        sizeBytes: 10,
        archive: 'zip',
        binPath: 'pkg/tool',
      },
    },
  },
  health: { args: ['--version'], expect: '^tool 1\\.2\\.3' },
  ...over,
})

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'mw-svc2-'))
  const src = join(dir, 'src', 'pkg')
  await mkdir(src, { recursive: true })
  await writeFile(join(src, 'tool'), '#!/bin/sh\necho "tool 1.2.3"\n')
  zip = join(dir, 'tool.zip')
  await promisify(execFile)('zip', ['-qr', zip, 'pkg'], { cwd: join(dir, 'src') })
})

function setup(over: { manifests?: ModuleManifest[]; free?: number; arch?: string } = {}) {
  const events: ModuleView[] = []
  const toolsDir = join(dir, 'tools')
  const service = createModuleService({
    manifests: over.manifests ?? [manifest()],
    toolsDir,
    platform: 'darwin',
    arch: over.arch ?? 'arm64',
    state: createStateStore(toolsDir),
    run: createRun(30_000),
    freeDiskBytes: async () => over.free ?? 1e12,
    bundledTarget: (_p, bin) => ({ file: bin, args: [] }),
    onChange: (v) => events.push(v),
    download: async ({ dest, onProgress }) => {
      await mkdir(join(toolsDir, '_downloads'), { recursive: true })
      await copyFile(zip, dest)
      onProgress?.(10, 10)
    },
  })
  return { service, events }
}

posix('module service', () => {
  it('lists a missing module, installs it, and ends ready', async () => {
    const { service, events } = setup()
    expect((await service.list())[0]?.state).toBe('missing')
    expect((await service.install('tool')).state).toBe('ready')
    await expect(access(join(dir, 'tools', '_downloads', 'tool-1.2.3.zip'))).rejects.toThrow()
    expect(events.map((e) => e.state)).toEqual(
      expect.arrayContaining(['downloading', 'installing', 'ready']),
    )
  })

  it('shows not available on a machine without an artifact', async () => {
    const { service } = setup({ arch: 'x64' })
    expect((await service.list())[0]).toMatchObject({ state: 'unavailable' })
  })

  it('refuses to install without enough free disk', async () => {
    const { service } = setup({ free: 5 })
    expect(await service.install('tool')).toMatchObject({
      state: 'missing',
      error: expect.stringMatching(/disk/i),
    })
  })

  it('reports broken after the installed tool disappears, and repair fixes it', async () => {
    const { service } = setup()
    await service.install('tool')
    await writeFile(join(dir, 'tools', 'tool', '1.2.3', 'pkg', 'tool'), '#!/bin/sh\necho wrong\n')
    expect((await service.recheckAll())[0]?.state).toBe('broken')
    expect((await service.repair('tool')).state).toBe('ready')
  })

  it('marks a failed download broken with the reason', async () => {
    const toolsDir = join(dir, 'tools')
    const service = createModuleService({
      manifests: [manifest()],
      toolsDir,
      platform: 'darwin',
      arch: 'arm64',
      state: createStateStore(toolsDir),
      run: createRun(30_000),
      freeDiskBytes: async () => 1e12,
      bundledTarget: (_p, bin) => ({ file: bin, args: [] }),
      onChange: vi.fn(),
      download: async () => {
        throw new Error('Checksum mismatch')
      },
    })
    expect(await service.install('tool')).toMatchObject({
      state: 'broken',
      error: 'Checksum mismatch',
    })
  })

  it('bundled modules are checked, not downloaded', async () => {
    const bundled = manifest({
      id: 'hf',
      delivery: { kind: 'bundled', packageName: 'p', bin: '/bin/sh' },
      health: { args: ['-c', 'echo tool 1.2.3'], expect: '^tool' },
    })
    const { service } = setup({ manifests: [bundled] })
    expect((await service.list())[0]?.state).toBe('ready')
  })
})
