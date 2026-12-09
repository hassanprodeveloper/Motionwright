import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { colourOf, cssCues, htmlCues } from './site-cues'

const read = (name: string): string =>
  readFileSync(new URL(`./fixtures/sites/${name}`, import.meta.url), 'utf8')

describe('colourOf', () => {
  it('normalises hex, rgb and named values and skips the rest', () => {
    expect(colourOf('#FFF')).toBe('#ffffff')
    expect(colourOf('#ff5500')).toBe('#ff5500')
    expect(colourOf('#ff5500ff')).toBe('#ff5500')
    expect(colourOf('#ff550000')).toBeUndefined()
    expect(colourOf('rgb(10, 20, 30)')).toBe('#0a141e')
    expect(colourOf('rgb(10 20 30 / 0.5)')).toBeUndefined()
    expect(colourOf('rgba(10,20,30,1)')).toBe('#0a141e')
    expect(colourOf('Tomato')).toBe('#ff6347')
    expect(colourOf('transparent')).toBeUndefined()
    expect(colourOf('var(--x)')).toBeUndefined()
  })
})

describe('htmlCues on real pages (heads recorded 2026-12-09)', () => {
  it('Bootstrap: Google Fonts link, theme-color, icons and og:image', () => {
    const c = htmlCues(read('bootstrap.head.html'), 'https://getbootstrap.com/')
    expect(c.googleFonts.map((f) => f.family)).toEqual(['Geist Mono', 'Geist'])
    expect(c.themeColor).toBe('#ffffff')
    expect(c.icons.find((i) => i.kind === 'apple-touch-icon')?.size).toBe('180x180')
    expect(c.icons.some((i) => i.kind === 'icon' && i.url.endsWith('favicon-32x32.png'))).toBe(true)
    expect(c.icons.some((i) => i.url.includes('safari-pinned-tab'))).toBe(false)
    expect(c.icons.find((i) => i.kind === 'og-image')?.url).toBe(
      'https://getbootstrap.com/docs/6.0/assets/brand/bootstrap-social.png',
    )
    expect(c.stylesheets).toContain('https://getbootstrap.com/docs/6.0/dist/css/bootstrap.min.css')
  })
  it('python.org: no theme-color, site name from og:site_name, relative sheets resolved', () => {
    const c = htmlCues(read('python.head.html'), 'https://www.python.org/')
    expect(c.themeColor).toBeUndefined()
    expect(c.siteName).toBe('Python.org')
    expect(c.stylesheets[0]).toMatch(/^https:\/\/www\.python\.org\/static\/stylesheets\/style\./)
    expect(c.googleFonts).toEqual([])
  })
  it('Tailwind: theme-color is added by a script (never run), so none; sheets found', () => {
    const c = htmlCues(read('tailwind.head.html'), 'https://tailwindcss.com/')
    expect(c.themeColor).toBeUndefined()
    expect(c.stylesheets.length).toBeGreaterThan(0)
  })
  it('does not read a script, an event handler or a javascript address', () => {
    const c = htmlCues(
      '<head><link rel="icon" href="javascript:alert(1)"><meta name="theme-color" content="red;x"></head>',
      'https://a.example/',
    )
    expect(c.icons).toEqual([])
    expect(c.themeColor).toBeUndefined()
  })
})

describe('cssCues on real stylesheets', () => {
  it('Bootstrap: custom property colours, no neutrals', () => {
    const c = cssCues([read('bootstrap.css')])
    expect(c.colours.length).toBeGreaterThan(0)
    expect(c.colours.length).toBeLessThanOrEqual(8)
    for (const x of c.colours) expect(x.hex).toMatch(/^#[0-9a-f]{6}$/)
    expect(c.colours.some((x) => x.hex === '#ffffff' || x.hex === '#000000')).toBe(false)
  })
  it('python.org: font families by count, icon fonts and generics left out', () => {
    const c = cssCues([read('python.css')])
    expect(c.fonts[0]?.family).toBe('SourceSansProBold')
    expect(c.fonts[0]?.source).toBe('css')
    expect(c.fonts.map((f) => f.family)).not.toContain('Pythonicon')
    expect(c.fonts.map((f) => f.family)).not.toContain('Arial')
    expect(c.fonts.length).toBeLessThanOrEqual(6)
  })
  it('Tailwind: var() font names are not families', () => {
    const c = cssCues([read('tailwind.css')])
    for (const f of c.fonts) expect(f.family).not.toMatch(/var\(|^--/)
  })
  it('survives broken css', () => {
    expect(cssCues(['a{color:#ff0000;;}} b{{{ font-family: "Inter", sans-serif']).colours).toEqual([
      { hex: '#ff0000', count: 1 },
    ])
  })
  it('counts a custom property colour', () => {
    const c = cssCues([':root{--brand:#FF5500} a{color:#ff5500} p{border-color:rgb(255,85,0)}'])
    expect(c.colours).toEqual([{ hex: '#ff5500', count: 3 }])
  })
})
