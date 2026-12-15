import { describe, expect, it } from 'vitest'
import { checkAlphaBackground } from './alpha-background'

const page = (css: string, body = '') =>
  `<html><head><style>${css}</style></head><body${body}><div id="root" data-composition-id="main"></div></body></html>`

describe('S5 alpha composition has no page background', () => {
  it('passes a transparent page and a filled lower-third box', () => {
    const html = page('html,body{margin:0;background:transparent} .bar{background:#0a84ff}')
    expect(checkAlphaBackground(html)).toEqual([])
    expect(checkAlphaBackground(page('body{margin:0}'))).toEqual([])
  })
  it('flags a solid html/body/root background from css or inline style', () => {
    for (const html of [
      page('body{background:#000}'),
      page('html{background-color:rgb(0,0,0)}'),
      page(':root{background:linear-gradient(#000,#111)}'),
      page('', ' style="background:#fff"'),
    ]) {
      const f = checkAlphaBackground(html)
      expect(f).toHaveLength(1)
      expect(f[0]).toMatchObject({ code: 'alpha-background', severity: 'error' })
    }
  })
  it('accepts none, transparent and fully transparent rgba', () => {
    for (const bg of ['none', 'transparent', 'rgba(0,0,0,0)', 'rgba(0, 0, 0, 0.0)'])
      expect(checkAlphaBackground(page(`body{background:${bg}}`))).toEqual([])
  })
})
