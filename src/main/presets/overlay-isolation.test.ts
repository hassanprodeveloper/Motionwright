import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildRenderArgs } from '../render/hyperframes-args'
import { screenshotArgs } from '../still/chrome-args'

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n)
    return statSync(p).isDirectory() ? walk(p) : [p]
  })

describe('the safe-area overlay is never part of an export', () => {
  it('no code that renders or exports mentions the overlay', () => {
    const files = [
      ...walk(join(__dirname, '..', 'render')),
      ...walk(join(__dirname, '..', 'still')),
    ]
    for (const f of files.filter((x) => x.endsWith('.ts') && !x.endsWith('.test.ts')))
      expect(readFileSync(f, 'utf8'), f).not.toMatch(/SafeAreaOverlay|overlayInsets|safeArea/)
  })

  it('render and screenshot arguments carry no safe-area value', () => {
    const render = buildRenderArgs({
      compositionDir: '/c',
      outFile: '/o.mp4',
      stage: 'final',
      footage: [],
      fps: 30,
    })
    const shot = screenshotArgs({
      page: '/c/page.html',
      out: '/o.png',
      profileDir: '/p',
      canvas: { width: 1080, height: 1350 },
    })
    expect([...render, ...shot].join(' ')).not.toMatch(/safe/i)
  })
})
