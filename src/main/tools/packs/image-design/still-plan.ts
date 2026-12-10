import { existsSync } from 'node:fs'
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import type { DesignTarget } from '@shared/design-targets'

/** What an export will make, decided before any browser starts. Ported from `src/main/still/plan.ts`. */
export type StillPlan =
  { ok: true; sources: string[]; pages: number } | { ok: false; error: string }

const no = (error: string): StillPlan => ({ ok: false, error })
const two = (n: number): string => String(n).padStart(2, '0')

/** Pages of a PDF post: one `<section class="page">` each. */
export function countPages(html: string): number {
  return (html.match(/<section\b[^>]*\bclass\s*=\s*["'][^"']*\bpage\b[^"']*["']/gi) ?? []).length
}

async function planSlides(workRoot: string, max: number): Promise<StillPlan> {
  const names = (await readdir(join(workRoot, 'slides')).catch(() => [] as string[]))
    .filter((n) => /\.html?$/i.test(n))
    .sort()
  if (names.length === 0)
    return no(
      'The carousel has no slides. Write slides/01.html, slides/02.html and so on with image_write.',
    )
  const stray = names.find((n) => !/^\d{2}\.html$/.test(n))
  if (stray)
    return no(`"slides/${stray}" is not a slide name. Name slides 01.html, 02.html and so on.`)
  if (names.length > max)
    return no(`A carousel has at most ${max} slides, but there are ${names.length}.`)
  for (const [i, name] of names.entries())
    if (name !== `${two(i + 1)}.html`)
      return no(`The slides are not in order: slides/${two(i + 1)}.html is missing.`)
  return { ok: true, sources: names.map((n) => join(workRoot, 'slides', n)), pages: names.length }
}

/**
 * single → index.html (missing: error naming image_write); slides → slides/NN.html, two digits, in order,
 * no gaps, ≤ maxPages, stray names refused; pages → index.html with 1..maxPages sections.
 */
export async function planStill(target: DesignTarget, workRoot: string): Promise<StillPlan> {
  if (target.layout === 'slides') return planSlides(workRoot, target.maxPages)
  const index = join(workRoot, 'index.html')
  if (!existsSync(index))
    return no('The design has no index.html. Write it with image_write first.')
  if (target.layout === 'single') return { ok: true, sources: [index], pages: 1 }
  const pages = countPages(await readFile(index, 'utf8'))
  if (pages === 0)
    return no(
      'The document has no pages. Put each page in a <section class="page"> of exactly the canvas size.',
    )
  if (pages > target.maxPages)
    return no(`A ${target.label} has at most ${target.maxPages} pages, but there are ${pages}.`)
  return { ok: true, sources: [index], pages }
}
