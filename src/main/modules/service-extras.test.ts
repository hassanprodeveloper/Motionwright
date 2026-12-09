import { execFile } from 'node:child_process'
import { access, mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { beforeEach, describe, expect, it } from 'vitest'
import type { ModuleManifest } from '@shared/modules'
import type { Run } from '../claude/probe'
import { createModuleService } from './service'
import { createStateStore } from './state'

const posix = process.platform === 'win32' ? describe.skip : describe
let dir: string
let tgz: string

const extra = (name: string, kind: 'file' | 'wheel', path: string) => ({
  url: `https://e.com/${name}`,
  sha256: 'c'.repeat(64),
  sizeBytes: 7,
  kind,
  path,
})

const runtime: ModuleManifest = {
  id: 'speech-runtime',
  name: 'Speech runtime',
  capability: 'voice',
  purpose: '',
  version: '3.11.18.1',
  license: 'mixed',
  source: 'https://e.com',
  required: false,
  sizeBytes: 100,
  delivery: {
    kind: 'download',
    artifacts: {
      'darwin-arm64': {
        url: 'https://e.com/py.tar.gz',
        sha256: 'a'.repeat(64),
        sizeBytes: 100,
        archive: 'tar.gz',
        binPath: 'python/bin/python3',
        extras: [
          extra('a.whl', 'wheel', 'a-1-py3-none-any.whl'),
          extra('b.whl', 'wheel', 'b-1-py3-none-any.whl'),
          extra('m.bin', 'file', 'models/m.bin'),
        ],
      },
    },
  },
  health: { args: ['-c', 'x'], expect: '^py ok' },
}

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'mw-extras-'))
  const bin = join(dir, 'src', 'python', 'bin')
  await mkdir(bin, { recursive: true })
  await writeFile(join(bin, 'python3'), '#!/bin/sh\necho "py ok"\n')
  tgz = join(dir, 'py.tar.gz')
  await promisify(execFile)('tar', ['czf', tgz, 'python'], { cwd: join(dir, 'src') })
})

function setup(pip: Run) {
  const toolsDir = join(dir, 'tools')
  const downloaded: string[] = []
  const progress: number[] = []
  const service = createModuleService({
    manifests: [runtime],
    toolsDir,
    platform: 'darwin',
    arch: 'arm64',
    state: createStateStore(toolsDir),
    run: async (file, args) => (args[0] === '-I' ? pip(file, args) : { ok: true, stdout: 'py ok' }),
    freeDiskBytes: async () => 1e12,
    bundledTarget: (_p, bin) => ({ file: bin, args: [] }),
    onChange: (v) => v.progress && progress.push(v.progress.doneBytes),
    download: async ({ url, dest, onProgress }) => {
      downloaded.push(url)
      await mkdir(join(dest, '..'), { recursive: true })
      if (dest.endsWith('.tar.gz')) await promisify(execFile)('cp', [tgz, dest])
      else await writeFile(dest, `data of ${url}`)
      onProgress?.(7, 7)
    },
  })
  return { service, downloaded, progress, toolsDir }
}

posix('module service: extras', () => {
  it('downloads the archive and every extra, places files and installs wheels with pip, offline', async () => {
    const calls: string[][] = []
    const { service, downloaded, toolsDir } = setup(async (file, args) => {
      calls.push([file, ...args])
      return { ok: true, stdout: '' }
    })
    expect((await service.install('speech-runtime')).state).toBe('ready')
    expect(downloaded).toHaveLength(4)
    expect(
      await readFile(join(toolsDir, 'speech-runtime', '3.11.18.1', 'models', 'm.bin'), 'utf8'),
    ).toContain('m.bin')
    const pip = calls[0] ?? []
    expect(pip.slice(1, 8)).toEqual([
      '-I',
      '-m',
      'pip',
      'install',
      '--no-index',
      '--no-deps',
      '--no-warn-script-location',
    ])
    expect(pip.filter((a) => a.endsWith('.whl'))).toHaveLength(2)
    await expect(access(join(toolsDir, '_downloads', 'speech-runtime-3.11.18.1'))).rejects.toThrow()
  })

  it('goes broken and keeps no install when pip fails, and says why', async () => {
    const { service, toolsDir } = setup(async () => ({
      ok: false,
      reason: 'exit',
      detail: 'exited with code 1',
    }))
    const view = await service.install('speech-runtime')
    expect(view.state).toBe('broken')
    expect(view.error).toMatch(/pip/i)
    await expect(access(join(toolsDir, 'speech-runtime', '3.11.18.1'))).rejects.toThrow()
  })

  it('shows the full download size and progress across every file', async () => {
    const { service, progress } = setup(async () => ({ ok: true, stdout: '' }))
    expect((await service.list())[0]?.sizeBytes).toBe(100 + 7 * 3)
    await service.install('speech-runtime')
    expect(Math.max(...progress)).toBeGreaterThan(100)
  })
})
