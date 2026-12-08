import { execFile } from 'node:child_process'
import { access, mkdir, mkdtemp, readFile, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { beforeEach, describe, expect, it } from 'vitest'
import { installArchive } from './install'
import { createStateStore } from './state'

const posix = process.platform === 'win32' ? describe.skip : describe
let dir: string

async function makeZip(): Promise<string> {
  const src = join(dir, 'src', 'pkg')
  await mkdir(src, { recursive: true })
  await writeFile(join(src, 'tool'), '#!/bin/sh\necho "tool 1.2.3"\n')
  const zip = join(dir, 'tool.zip')
  await promisify(execFile)('zip', ['-qr', zip, 'pkg'], { cwd: join(dir, 'src') })
  return zip
}

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'mw-inst-'))
})

posix('installArchive', () => {
  it('extracts into tools/<id>/<version>, makes the binary executable and records state', async () => {
    const zip = await makeZip()
    const tools = join(dir, 'tools')
    const store = createStateStore(tools)
    const bin = await installArchive({
      toolsDir: tools,
      id: 'tool',
      version: '1.2.3',
      archivePath: zip,
      archive: 'zip',
      binPath: 'pkg/tool',
    })
    expect(bin).toBe(join(tools, 'tool', '1.2.3', 'pkg', 'tool'))
    expect((await stat(bin)).mode & 0o111).not.toBe(0)
    await store.setInstalled('tool', { version: '1.2.3', binPath: bin })
    expect((await createStateStore(tools).load()).installed['tool']?.version).toBe('1.2.3')
  })

  it('leaves no half-installed folder when extraction fails', async () => {
    const bad = join(dir, 'bad.zip')
    await writeFile(bad, 'not a zip')
    const tools = join(dir, 'tools')
    await expect(
      installArchive({
        toolsDir: tools,
        id: 'x',
        version: '1.0.0',
        archivePath: bad,
        archive: 'zip',
        binPath: 'a',
      }),
    ).rejects.toThrow()
    await expect(access(join(tools, 'x', '1.0.0'))).rejects.toThrow()
  })

  it('gunzips a single-file archive into place and makes it executable', async () => {
    const raw = join(dir, 'ffmpeg')
    await writeFile(raw, '#!/bin/sh\necho ffmpeg\n')
    await promisify(execFile)('gzip', ['-k', raw])
    const bin = await installArchive({
      toolsDir: join(dir, 'tools'),
      id: 'ffmpeg',
      version: '6.1.1',
      archivePath: raw + '.gz',
      archive: 'gz',
      binPath: 'ffmpeg',
    })
    expect(await readFile(bin, 'utf8')).toContain('echo ffmpeg')
    expect((await stat(bin)).mode & 0o111).not.toBe(0)
  })
})

posix('installArchive tar.gz', () => {
  it('extracts a tar.gz with the OS tar and makes the binary executable', async () => {
    const src = join(dir, 'src', 'python', 'bin')
    await mkdir(src, { recursive: true })
    await writeFile(join(src, 'python3'), '#!/bin/sh\necho py\n')
    const tgz = join(dir, 'py.tar.gz')
    await promisify(execFile)('tar', ['czf', tgz, 'python'], { cwd: join(dir, 'src') })
    const bin = await installArchive({
      toolsDir: join(dir, 'tools'),
      id: 'speech-runtime',
      version: '3.11.18.1',
      archivePath: tgz,
      archive: 'tar.gz',
      binPath: 'python/bin/python3',
    })
    expect(bin).toBe(join(dir, 'tools', 'speech-runtime', '3.11.18.1', 'python', 'bin', 'python3'))
    expect((await stat(bin)).mode & 0o111).not.toBe(0)
  })

  it('leaves nothing behind when the tar.gz is broken', async () => {
    const bad = join(dir, 'bad.tar.gz')
    await writeFile(bad, 'not a tarball')
    await expect(
      installArchive({
        toolsDir: join(dir, 'tools'),
        id: 'y',
        version: '1.0.0',
        archivePath: bad,
        archive: 'tar.gz',
        binPath: 'a',
      }),
    ).rejects.toThrow()
    await expect(access(join(dir, 'tools', 'y', '1.0.0'))).rejects.toThrow()
  })
})
