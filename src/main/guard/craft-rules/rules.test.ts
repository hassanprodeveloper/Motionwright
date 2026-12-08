import { describe, expect, it } from 'vitest'
import { buildInput } from './input'
import type { CraftRule } from './types'
import { emojiIcons } from './emoji-icons'
import { fontFamilies } from './font-families'
import { smallText } from './small-text'

const canvas = { width: 1080, height: 1920 } // 2.5% = 48px, 1.5% = 28.8px
export const page = (css: string, body = '<h1 class="clip">Hello</h1>'): string =>
  `<!doctype html><html><head><style>${css}</style></head><body>${body}</body></html>`
export const run = (rule: CraftRule, html: string) => rule(buildInput('index.html', html, canvas))

describe('small text', () => {
  it('passes text at or above 2.5% of the canvas height', () => {
    expect(run(smallText, page('h1 { font-size: 48px }'))).toEqual([])
    expect(run(smallText, page('h1 { font: 600 72px sans-serif }'))).toEqual([])
    expect(run(smallText, page('h1 { font-size: 3rem }'))).toEqual([])
  })
  it('warns between 1.5% and 2.5%', () => {
    const f = run(smallText, page('p { font-size: 36px }'))
    expect(f).toHaveLength(1)
    expect(f[0]).toMatchObject({
      code: 'craft_small_text',
      severity: 'warning',
      file: 'index.html',
    })
  })
  it('errors below 1.5%, also for inline styles', () => {
    expect(run(smallText, page('p { font-size: 20px }'))[0]?.severity).toBe('error')
    const inline = page('', '<p style="font-size:12px">tiny</p>')
    expect(run(smallText, inline)[0]?.severity).toBe('error')
  })
  it('names the smallest size in the message', () => {
    expect(
      run(smallText, page('p { font-size: 20px } small { font-size: 30px }'))[0]?.message,
    ).toContain('20px')
  })
})

describe('font families', () => {
  it('passes one or two families', () => {
    const css = 'h1 { font-family: Inter, sans-serif } p { font: 40px Georgia, serif }'
    expect(run(fontFamilies, page(css))).toEqual([])
  })
  it('does not count a fallback stack as another family', () => {
    const css = 'h1 { font-family: "Inter", Arial, sans-serif } p { font-family: Inter, Arial }'
    expect(run(fontFamilies, page(css))).toEqual([])
  })
  it('flags more than two families and lists them', () => {
    const css =
      'h1 { font-family: Inter } p { font-family: Georgia } b { font-family: "Courier New" }'
    const f = run(fontFamilies, page(css))
    expect(f).toHaveLength(1)
    expect(f[0]).toMatchObject({ code: 'craft_font_families', severity: 'warning' })
    expect(f[0]?.message).toMatch(/inter.*georgia.*courier new/i)
  })
})

describe('emoji used as icons', () => {
  it('passes plain text, symbols and entities', () => {
    expect(run(emojiIcons, page('', '<p>Save 20% (c) 2026 &copy; Q&A</p>'))).toEqual([])
  })
  it('flags an emoji in the visible text', () => {
    const f = run(emojiIcons, page('', '<div>🚀 Launch</div>'))
    expect(f).toHaveLength(1)
    expect(f[0]).toMatchObject({ code: 'craft_emoji_icon', severity: 'warning' })
  })
  it('ignores emoji inside scripts and styles', () => {
    expect(run(emojiIcons, page('/* 🚀 */', '<script>const a = "🚀"</script>'))).toEqual([])
  })
})
