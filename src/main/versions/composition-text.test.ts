import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { compositionText } from './composition-text'

describe('compositionText', () => {
  it('lists text files with their paths and skips binary ones', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-comp-'))
    await mkdir(join(dir, 'css'))
    await writeFile(join(dir, 'index.html'), '<p>a</p>')
    await writeFile(join(dir, 'css', 'a.css'), 'p{}')
    await writeFile(join(dir, 'logo.png'), 'binary')
    const text = await compositionText(dir)
    expect(text).toContain('--- index.html\n<p>a</p>')
    expect(text).toContain('--- css/a.css\np{}')
    expect(text).not.toContain('logo.png')
  })
  it('leaves out the brand folder (an svg logo is not code the agent wrote)', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-comp-'))
    await mkdir(join(dir, 'brand'))
    await writeFile(join(dir, 'index.html'), '<p>a</p>')
    await writeFile(join(dir, 'brand', 'logo.svg'), '<svg></svg>')
    expect(await compositionText(dir)).not.toContain('brand')
  })
  it('stops at the size cap and says so', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-comp-'))
    await writeFile(join(dir, 'index.html'), 'x'.repeat(500))
    const text = await compositionText(dir, 100)
    expect(text.length).toBeLessThan(200)
    expect(text).toMatch(/cut/i)
  })
  it('is empty when the folder does not exist', async () => {
    expect(await compositionText(join(tmpdir(), 'mw-none-xyz'))).toBe('')
  })
})
