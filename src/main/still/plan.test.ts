import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { planStill } from './plan'

async function folder(slides: string[], index?: string): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'mw-plan-'))
  await mkdir(join(dir, 'slides'), { recursive: true })
  for (const s of slides) await writeFile(join(dir, 'slides', s), '<p>x</p>')
  if (index !== undefined) await writeFile(join(dir, 'index.html'), index)
  return dir
}
const nums = (n: number): string[] =>
  Array.from({ length: n }, (_, i) => `${String(i + 1).padStart(2, '0')}.html`)
const pages = (n: number): string =>
  Array.from({ length: n }, () => '<section class="page">x</section>').join('')

describe('planStill slider', () => {
  it('lists the slides in order', async () => {
    const dir = await folder(['02.html', '01.html', '03.html'])
    const plan = await planStill('slider', dir, 10)
    expect(plan.ok && plan.sources.map((s) => basename(s))).toEqual([
      '01.html',
      '02.html',
      '03.html',
    ])
  })

  it('accepts exactly 10 slides and refuses 11', async () => {
    expect((await planStill('slider', await folder(nums(10)), 10)).ok).toBe(true)
    expect(await planStill('slider', await folder(nums(11)), 10)).toMatchObject({
      ok: false,
      error: expect.stringContaining('10'),
    })
  })

  it('names the gap in the sequence', async () => {
    expect(await planStill('slider', await folder(['01.html', '03.html']), 10)).toMatchObject({
      ok: false,
      error: expect.stringContaining('02.html'),
    })
  })

  it('wants the sequence to start at 01', async () => {
    expect((await planStill('slider', await folder(['02.html', '03.html']), 10)).ok).toBe(false)
  })

  it('refuses html files that are not two-digit names', async () => {
    expect(await planStill('slider', await folder(['01.html', 'intro.html']), 10)).toMatchObject({
      ok: false,
      error: expect.stringContaining('intro.html'),
    })
  })

  it('refuses a folder with no slides', async () => {
    expect(await planStill('slider', await folder([]), 10)).toMatchObject({
      ok: false,
      error: expect.stringContaining('slides/01.html'),
    })
  })
})

describe('planStill image and pdf', () => {
  it('needs index.html', async () => {
    for (const kind of ['image', 'pdf'] as const)
      expect(await planStill(kind, await folder([]), 20)).toMatchObject({
        ok: false,
        error: expect.stringContaining('index.html'),
      })
  })

  it('counts the pages of a pdf', async () => {
    const plan = await planStill('pdf', await folder([], pages(3)), 20)
    expect(plan).toMatchObject({ ok: true, pages: 3 })
  })

  it('accepts 20 pages and refuses 21 or none', async () => {
    expect((await planStill('pdf', await folder([], pages(20)), 20)).ok).toBe(true)
    expect(await planStill('pdf', await folder([], pages(21)), 20)).toMatchObject({ ok: false })
    expect(await planStill('pdf', await folder([], '<p>no pages</p>'), 20)).toMatchObject({
      ok: false,
      error: expect.stringContaining('section class="page"'),
    })
  })

  it('treats an image as one page', async () => {
    expect(await planStill('image', await folder([], '<p>x</p>'), 1)).toMatchObject({
      ok: true,
      pages: 1,
    })
  })
})
