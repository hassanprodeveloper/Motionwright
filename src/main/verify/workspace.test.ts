import { mkdir, mkdtemp, readFile, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { MAX_FILE_BYTES, defaultAssetName, placeElementFile, writeWorkFiles } from './workspace'

let dir: string
beforeEach(async () => {
  dir = join(await mkdtemp(join(tmpdir(), 'mw-work-')), 'work', 'video', 'launch')
})
const write = (files: { path: string; content: string }[], ext?: string[]) =>
  writeWorkFiles(dir, files, ext)

describe('AC-10 writeWorkFiles keeps files inside the work folder (ported from agent/write-files)', () => {
  it('writes files, creating folders, and overwrites existing ones', async () => {
    expect(
      await write([
        { path: 'index.html', content: 'one' },
        { path: 'css/a.css', content: 'b' },
      ]),
    ).toEqual({
      ok: true,
      written: ['index.html', 'css/a.css'],
    })
    await write([{ path: 'index.html', content: 'two' }])
    expect(await readFile(join(dir, 'index.html'), 'utf8')).toBe('two')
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

  it('rejects a path through a symlinked folder or over a symlinked file', async () => {
    const outside = await mkdtemp(join(tmpdir(), 'mw-outside-'))
    await mkdir(dir, { recursive: true })
    await symlink(outside, join(dir, 'link'))
    expect((await write([{ path: 'link/evil.html', content: 'x' }])).ok).toBe(false)
    await expect(readFile(join(outside, 'evil.html'))).rejects.toThrow()
    await symlink(join(outside, 't.html'), join(dir, 'index.html'))
    expect((await write([{ path: 'index.html', content: 'x' }])).ok).toBe(false)
  })

  it('only allows the given text types (logo folders allow .svg only)', async () => {
    expect((await write([{ path: 'run.sh', content: 'x' }])).ok).toBe(false)
    expect((await write([{ path: 'noext', content: 'x' }])).ok).toBe(false)
    expect((await write([{ path: 'a.html', content: 'x' }], ['.svg'])).ok).toBe(false)
    expect((await write([{ path: 'concepts/01.svg', content: '<svg/>' }], ['.svg'])).ok).toBe(true)
  })

  it('caps one file and one call', async () => {
    expect((await write([{ path: 'a.html', content: 'x'.repeat(MAX_FILE_BYTES + 1) }])).ok).toBe(
      false,
    )
    const many = Array.from({ length: 6 }, (_, i) => ({
      path: `f${i}.html`,
      content: 'x'.repeat(MAX_FILE_BYTES),
    }))
    expect((await write(many)).ok).toBe(false)
  })
})

/** 1x1 transparent PNG. */
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
)

describe('AC-11 placeElementFile copies a library file into assets/', () => {
  it('copies and reports the relative path and pixel size', async () => {
    const src = join(await mkdtemp(join(tmpdir(), 'mw-el-')), 'face.png')
    await writeFile(src, PNG)
    const r = await placeElementFile(dir, src, 'face.png')
    expect(r).toEqual({ ok: true, path: 'assets/face.png', width: 1, height: 1 })
    expect(await readFile(join(dir, 'assets', 'face.png'))).toEqual(PNG)
  })
  it('defaults the name to the slugified element name plus its extension', () => {
    expect(defaultAssetName({ name: 'Inter Display', file: '/lib/x/Inter.WOFF2' })).toBe(
      'inter-display.woff2',
    )
    expect(defaultAssetName({ name: 'Me & you!', file: '/lib/a.png' })).toBe('me-you.png')
  })
  it('places fonts without a pixel size', async () => {
    const src = join(await mkdtemp(join(tmpdir(), 'mw-el-')), 'inter.woff2')
    await writeFile(src, 'font')
    expect(await placeElementFile(dir, src, 'inter.woff2')).toEqual({
      ok: true,
      path: 'assets/inter.woff2',
    })
  })
  it('refuses names that leave assets/ and missing sources', async () => {
    expect((await placeElementFile(dir, '/nope/face.png', 'face.png')).ok).toBe(false)
    const src = join(await mkdtemp(join(tmpdir(), 'mw-el-')), 'a.png')
    await writeFile(src, PNG)
    expect((await placeElementFile(dir, src, '../a.png')).ok).toBe(false)
  })
})
