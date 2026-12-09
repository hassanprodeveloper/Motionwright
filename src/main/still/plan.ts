import { existsSync } from 'node:fs'
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import type { StillKind } from '@shared/still'

/** What an export will make, decided before any browser starts. */
export type StillPlan =
  { ok: true; sources: string[]; pages: number } | { ok: false; error: string }

const no = (error: string): StillPlan => ({ ok: false, error })
const two = (n: number): string => String(n).padStart(2, '0')

/** Pages of a PDF post: one `<section class="page">` each. */
export function countPages(html: string): number {
  return (html.match(/<section\b[^>]*\bclass\s*=\s*["'][^"']*\bpage\b[^"']*["']/gi) ?? []).length
}

async function planSlides(compositionDir: string, max: number): Promise<StillPlan> {
  const names = (await readdir(join(compositionDir, 'slides')).catch(() => [] as string[]))
    .filter((n) => /\.html?$/i.test(n))
    .sort()
  if (names.length === 0)
    return no('The slider has no slides. Write slides/01.html, slides/02.html and so on.')
  const stray = names.find((n) => !/^\d{2}\.html$/.test(n))
  if (stray)
    return no(`"slides/${stray}" is not a slide name. Name slides 01.html, 02.html and so on.`)
  if (names.length > max)
    return no(`A slider has at most ${max} slides, but there are ${names.length}.`)
  for (const [i, name] of names.entries())
    if (name !== `${two(i + 1)}.html`)
      return no(`The slides are not in order: slides/${two(i + 1)}.html is missing.`)
  return {
    ok: true,
    sources: names.map((n) => join(compositionDir, 'slides', n)),
    pages: names.length,
  }
}

/** Checks the composition folder for the kind and lists the HTML files to capture, in order. */
export async function planStill(
  kind: StillKind,
  compositionDir: string,
  /** Most slides or pages the destination allows (its preset). */
  maxCount: number,
): Promise<StillPlan> {
  if (kind === 'slider') return planSlides(compositionDir, maxCount)
  const index = join(compositionDir, 'index.html')
  if (!existsSync(index))
    return no('The composition has no index.html. Write it with write_files first.')
  if (kind === 'image') return { ok: true, sources: [index], pages: 1 }
  const pages = countPages(await readFile(index, 'utf8'))
  if (pages === 0)
    return no(
      'The PDF has no pages. Put each page in a <section class="page"> of exactly the canvas size.',
    )
  if (pages > maxCount)
    return no(`A PDF post has at most ${maxCount} pages, but there are ${pages}.`)
  return { ok: true, sources: [index], pages }
}
