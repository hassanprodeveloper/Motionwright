import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DESIGN_TARGETS } from '@shared/design-targets'
import { OFFLINE_CSP, pdfArgs, screenshotArgs } from './chrome-args'
import { writePageCopy } from './page-copy'
import { countPages, planStill } from './still-plan'

const work = async (files: Record<string, string>) => {
  const root = await mkdtemp(join(tmpdir(), 'mw-still-'))
  for (const [p, c] of Object.entries(files)) {
    await mkdir(join(root, p, '..'), { recursive: true })
    await writeFile(join(root, p), c)
  }
  return root
}
const page = '<section class="page">x</section>'

describe('AC-20 export planning, Chrome flags and page copies (ported from src/main/still)', () => {
  it('plans single, slides and pages targets', async () => {
    expect(await planStill(DESIGN_TARGETS.poster, await work({ 'index.html': 'x' }))).toMatchObject(
      { ok: true, pages: 1 },
    )
    expect((await planStill(DESIGN_TARGETS.poster, await work({}))).ok).toBe(false)
    const slides = await work({ 'slides/01.html': 'a', 'slides/02.html': 'b' })
    expect(await planStill(DESIGN_TARGETS['instagram-carousel'], slides)).toMatchObject({
      ok: true,
      pages: 2,
    })
    expect(
      await planStill(
        DESIGN_TARGETS['linkedin-document'],
        await work({ 'index.html': page + page }),
      ),
    ).toMatchObject({ ok: true, pages: 2 })
    expect(countPages(`<section class="page big">${page}`)).toBe(2)
  })
  it('refuses slide gaps, stray names, too many slides or pages', async () => {
    const gap = await planStill(
      DESIGN_TARGETS['instagram-carousel'],
      await work({ 'slides/01.html': 'a', 'slides/03.html': 'c' }),
    )
    expect(gap).toMatchObject({ ok: false, error: expect.stringContaining('02.html') })
    expect(
      (
        await planStill(
          DESIGN_TARGETS['instagram-carousel'],
          await work({ 'slides/one.html': 'a' }),
        )
      ).ok,
    ).toBe(false)
    const eleven = Object.fromEntries(
      Array.from({ length: 11 }, (_, i) => [`slides/${String(i + 1).padStart(2, '0')}.html`, 'x']),
    )
    expect((await planStill(DESIGN_TARGETS['instagram-carousel'], await work(eleven))).ok).toBe(
      false,
    )
    expect(
      (
        await planStill(
          DESIGN_TARGETS['linkedin-document'],
          await work({ 'index.html': page.repeat(21) }),
        )
      ).ok,
    ).toBe(false)
    expect(
      (
        await planStill(
          DESIGN_TARGETS['linkedin-document'],
          await work({ 'index.html': '<p>none</p>' }),
        )
      ).ok,
    ).toBe(false)
  })
  it('builds offline headless screenshot and pdf flags', () => {
    const s = screenshotArgs({
      page: '/w/p.html',
      out: '/o/a.png',
      profileDir: '/t',
      canvas: { width: 1080, height: 1350 },
    })
    expect(s).toEqual(
      expect.arrayContaining([
        '--headless',
        '--window-size=1080,1350',
        '--screenshot=/o/a.png',
        '--force-device-scale-factor=1',
        'file:///w/p.html',
      ]),
    )
    expect(pdfArgs({ page: '/w/p.html', out: '/o/a.pdf', profileDir: '/t' })).toEqual(
      expect.arrayContaining(['--print-to-pdf=/o/a.pdf', '--no-pdf-header-footer']),
    )
  })
  it('page copies get a base, the offline CSP and refuse files outside the work folder', async () => {
    const root = await work({
      'index.html': '<html><head></head><body><img src="assets/a.png"></body></html>',
      'bad.html': '<style>@import "../../x.css";</style>',
    })
    const tmp = join(root, '.tmp')
    const ok = await writePageCopy({
      source: join(root, 'index.html'),
      workRoot: root,
      tmpDir: tmp,
      name: '0.html',
    })
    expect(ok.ok).toBe(true)
    if (ok.ok) expect(await readFile(ok.file, 'utf8')).toContain(OFFLINE_CSP)
    const bad = await writePageCopy({
      source: join(root, 'bad.html'),
      workRoot: root,
      tmpDir: tmp,
      name: '1.html',
    })
    expect(bad).toMatchObject({ ok: false, error: expect.stringContaining('outside') })
  })
})
