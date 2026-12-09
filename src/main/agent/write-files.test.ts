import { mkdir, mkdtemp, readFile, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { MAX_FILE_BYTES, writeCompositionFiles } from './write-files'

let dir: string
beforeEach(async () => {
  dir = join(await mkdtemp(join(tmpdir(), 'mw-write-')), 'composition')
})

const write = (files: { path: string; content: string }[]) => writeCompositionFiles(dir, files)

describe('writeCompositionFiles', () => {
  it('writes files, creating folders, and overwrites existing ones', async () => {
    expect(
      await write([
        { path: 'index.html', content: 'one' },
        { path: 'css/a.css', content: 'b' },
      ]),
    ).toEqual({ ok: true, written: ['index.html', 'css/a.css'] })
    await write([{ path: 'index.html', content: 'two' }])
    expect(await readFile(join(dir, 'index.html'), 'utf8')).toBe('two')
    expect(await readFile(join(dir, 'css', 'a.css'), 'utf8')).toBe('b')
  })

  it.each([
    '/etc/passwd',
    '../x.html',
    'a/../../x.html',
    'C:\\x.html',
    '..\\x.html',
    'a/./b/../../../c.html',
    '',
    '.',
    'a\0.html',
  ])('rejects the escaping path %j and writes nothing', async (path) => {
    const r = await write([
      { path: 'ok.html', content: 'x' },
      { path, content: 'x' },
    ])
    expect(r.ok).toBe(false)
    await expect(readFile(join(dir, 'ok.html'))).rejects.toThrow()
  })

  it('rejects a path that goes through a symlink out of the folder', async () => {
    const outside = await mkdtemp(join(tmpdir(), 'mw-outside-'))
    await mkdir(dir, { recursive: true })
    await symlink(outside, join(dir, 'link'))
    const r = await write([{ path: 'link/evil.html', content: 'x' }])
    expect(r.ok).toBe(false)
    await expect(readFile(join(outside, 'evil.html'))).rejects.toThrow()
  })

  it('rejects writing over a symlinked file', async () => {
    const outside = join(await mkdtemp(join(tmpdir(), 'mw-outside-')), 't.html')
    await mkdir(dir, { recursive: true })
    await symlink(outside, join(dir, 'index.html'))
    expect((await write([{ path: 'index.html', content: 'x' }])).ok).toBe(false)
  })

  it('only allows text file types', async () => {
    expect((await write([{ path: 'run.sh', content: 'x' }])).ok).toBe(false)
    expect((await write([{ path: 'a.exe', content: 'x' }])).ok).toBe(false)
    expect((await write([{ path: 'noext', content: 'x' }])).ok).toBe(false)
  })

  it('caps one file and one call', async () => {
    expect((await write([{ path: 'a.html', content: 'x'.repeat(MAX_FILE_BYTES + 1) }])).ok).toBe(
      false,
    )
    const many = Array.from({ length: 11 }, (_, i) => ({
      path: `f${i}.html`,
      content: 'x'.repeat(MAX_FILE_BYTES),
    }))
    expect((await write(many)).ok).toBe(false)
  })
})
