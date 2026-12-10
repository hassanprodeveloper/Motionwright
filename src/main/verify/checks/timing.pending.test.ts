import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { VIDEO_TARGETS } from '@shared/design-targets'
import { checkTiming } from './timing'

const html = (name: string) => readFile(join(__dirname, '..', 'fixtures', name), 'utf8')
const short = VIDEO_TARGETS['instagram-story-video']

describe('AC-32 video timing checks', () => {
  it('passes a composition inside the target limits', async () => {
    expect(checkTiming(await html('composition-ok.html'), short)).toEqual([])
  })
  it('flags length over the limit, wrong canvas and clips outside the timeline', async () => {
    const f = checkTiming(await html('composition-bad.html'), short)
    const codes = f.map((x) => x.code)
    expect(codes).toContain('timing-bounds')
    expect(codes).toContain('canvas-size')
    expect(f.filter((x) => x.code === 'clip-bounds').map((x) => x.where)).toEqual([
      '#title',
      '#late',
    ])
    expect(f.every((x) => x.severity === 'error')).toBe(true)
  })
  it('flags a missing composition root', () => {
    expect(checkTiming('<html><body><h1>hi</h1></body></html>', short)[0]).toMatchObject({
      code: 'timing-bounds',
    })
  })
})
