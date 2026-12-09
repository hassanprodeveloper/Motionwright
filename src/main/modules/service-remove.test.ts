import { execFile } from 'node:child_process'
import { access, copyFile, mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { beforeEach, describe, expect, it } from 'vitest'
import type { ModuleManifest } from '@shared/modules'
import { createRun } from '../claude/probe'
import { createModuleService } from './service'
import { createStateStore } from './state'

const posix = process.platform === 'win32' ? describe.skip : describe
let dir: string
let zip: string

const base = {
  name: 'Tool',
  capability: 'c',
  purpose: '',
  version: '1.2.3',
  license: 'MIT',
  source: 'https://e.com',
  required: true,
  sizeBytes: 10,
  health: { args: ['--version'], expect: '^tool 1\\.2\\.3' },
}
const downloaded: ModuleManifest = {
  ...base,
  id: 'tool',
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
}
const bundled: ModuleManifest = {
  ...base,
  id: 'hyperframes',
  delivery: { kind: 'bundled', packageName: 'hyperframes', bin: 'cli.js' },
}

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'mw-remove-'))
  const src = join(dir, 'src', 'pkg')
  await mkdir(src, { recursive: true })
  await writeFile(join(src, 'tool'), '#!/bin/sh\necho "tool 1.2.3"\n')
  zip = join(dir, 'tool.zip')
  await promisify(execFile)('zip', ['-qr', zip, 'pkg'], { cwd: join(dir, 'src') })
})

function setup(inUse: () => Promise<boolean> = async () => false) {
  const toolsDir = join(dir, 'tools')
  const state = createStateStore(toolsDir)
  const service = createModuleService({
    manifests: [downloaded, bundled],
    toolsDir,
    platform: 'darwin',
    arch: 'arm64',
    state,
    run: createRun(30_000),
    freeDiskBytes: async () => 1e12,
    bundledTarget: () => ({ file: process.execPath, args: ['-e', 'console.log("tool 1.2.3")'] }),
    onChange: () => undefined,
    inUse,
    download: async ({ dest, onProgress }) => {
      await mkdir(join(toolsDir, '_downloads'), { recursive: true })
      await copyFile(zip, dest)
      onProgress?.(10, 10)
    },
  })
  return { service, state, toolsDir }
}
const exists = (path: string): Promise<boolean> =>
  access(path).then(
    () => true,
    () => false,
  )

posix('module remove', { timeout: 30_000 }, () => {
  it('deletes the files and the state entry, shows missing, and reinstalls', async () => {
    const { service, state, toolsDir } = setup()
    expect((await service.install('tool')).state).toBe('ready')
    expect(await exists(join(toolsDir, 'tool'))).toBe(true)
    const view = await service.remove('tool')
    expect(view).toMatchObject({ id: 'tool', state: 'missing', sizeBytes: 10 })
    expect(await exists(join(toolsDir, 'tool'))).toBe(false)
    expect((await state.load()).installed.tool).toBeUndefined()
    expect((await service.install('tool')).state).toBe('ready')
  })

  it('refuses a bundled module', async () => {
    const { service } = setup()
    await expect(service.remove('hyperframes')).rejects.toThrow(/built in/i)
  })

  it('refuses while a job uses modules', async () => {
    const { service, toolsDir } = setup(async () => true)
    await service.install('tool')
    await expect(service.remove('tool')).rejects.toThrow(/running/i)
    expect(await exists(join(toolsDir, 'tool'))).toBe(true)
  })

  it('refuses an unknown module', async () => {
    await expect(setup().service.remove('nope')).rejects.toThrow(/Unknown module/)
  })

  it('works for a module that was never installed', async () => {
    expect((await setup().service.remove('tool')).state).toBe('missing')
  })
})
