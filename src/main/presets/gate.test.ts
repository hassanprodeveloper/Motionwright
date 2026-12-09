import { describe, expect, it } from 'vitest'
import { presetOf } from '@shared/presets'
import { declaredOf, gateComposition } from './gate'

const root = (attrs: string): string =>
  `<!doctype html><body><div data-composition-id="main" ${attrs}></div></body>`

describe('declaredOf', () => {
  it('reads size and duration from the root element', () => {
    expect(
      declaredOf(root('data-start="0" data-duration="12.5" data-width="1080" data-height="1920"')),
    ).toEqual({ width: 1080, height: 1920, duration: 12.5 })
  })
  it('returns nothing for what is not declared', () => {
    expect(declaredOf('<p>hi</p>')).toEqual({})
  })
})

describe('gateComposition', () => {
  const short = presetOf('youtube-short')
  it('accepts a matching composition', () => {
    const html = root('data-duration="30" data-width="1080" data-height="1920"')
    expect(gateComposition(short, html)).toBeUndefined()
  })
  it('refuses a different size and says what to set', () => {
    const html = root('data-duration="30" data-width="1920" data-height="1080"')
    expect(gateComposition(short, html)).toMatch(/1920x1080.*1080x1920/)
  })
  it('refuses a composition longer than the app limit', () => {
    const html = root('data-duration="200" data-width="1080" data-height="1920"')
    expect(gateComposition(short, html)).toMatch(/YouTube Short/)
  })
  it('refuses a Reel longer than its app default and says so', () => {
    const html = root('data-duration="100" data-width="1080" data-height="1920"')
    expect(gateComposition(presetOf('instagram-reel'), html)).toMatch(/app default/)
  })
  it('lets a composition that declares nothing through', () => {
    expect(gateComposition(short, '<p>hi</p>')).toBeUndefined()
  })
})
