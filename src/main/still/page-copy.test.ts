import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { OFFLINE_CSP } from './chrome-args'
import { writePageCopy } from './page-copy'

async function setup(html: string) {
  const root = await mkdtemp(join(tmpdir(), 'mw-copy-'))
  const comp = join(root, 'composition')
  await mkdir(join(comp, 'slides'), { recursive: true })
  await writeFile(join(comp, 'slides', '01.html'), html)
  return { comp, source: join(comp, 'slides', '01.html'), tmp: join(root, 'tmp') }
}
const copy = async (html: string, extra = '') => {
  const s = await setup(html)
  const r = await writePageCopy({
    source: s.source,
    compositionDir: s.comp,
    tmpDir: s.tmp,
    name: 'p.html',
    headExtra: extra,
  })
  return { ...s, r }
}

describe('writePageCopy', () => {
  it('writes a copy outside the composition with a base, the policy and the extra head', async () => {
    const { r, comp } = await copy(
      '<html><head><title>x</title></head><body>hi</body></html>',
      '<style>a{}</style>',
    )
    if (!r.ok) throw new Error(r.error)
    const text = await readFile(r.file, 'utf8')
    expect(text).toContain(`<base href="file://${join(comp, 'slides')}/">`)
    expect(text).toContain(OFFLINE_CSP)
    expect(text).toContain('<style>a{}</style>')
    expect(text).toContain('<body>hi</body>')
  })

  it('works for a page without a head', async () => {
    const { r } = await copy('<p>bare</p>')
    expect(r.ok).toBe(true)
  })

  it('keeps remote references (the policy and the network guard block them) but allows local ones', async () => {
    const { r } = await copy(
      '<img src="https://example.com/a.png"><img src="../img/a.png"><div style="background:url(\'../img/b.png\')"></div><img src="data:image/png;base64,AAAA">',
    )
    expect(r.ok).toBe(true)
  })

  it.each([
    ['<img src="../../secret.png">'],
    ['<img src="/etc/passwd">'],
    ['<img src="file:///etc/passwd">'],
    ['<div style="background:url(../../x.png)"></div>'],
    ['<link rel="stylesheet" href="../../x.css">'],
  ])('refuses a reference outside the composition folder: %s', async (html) => {
    const { r } = await copy(html)
    expect(r).toMatchObject({
      ok: false,
      error: expect.stringContaining('outside the composition'),
    })
  })
})
