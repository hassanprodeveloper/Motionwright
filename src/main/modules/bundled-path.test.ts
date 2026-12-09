import { describe, expect, it } from 'vitest'
import { insideAsar, resolveBundledPath } from './bundled-path'

describe('resolveBundledPath', () => {
  it('points inside app.asar.unpacked for a packaged app', () => {
    expect(
      resolveBundledPath(
        '/Apps/Motionwright.app/Contents/Resources/app.asar',
        'node_modules',
        'hyperframes',
        'bin/hyperframes.mjs',
      ),
    ).toBe(
      '/Apps/Motionwright.app/Contents/Resources/app.asar.unpacked/node_modules/hyperframes/bin/hyperframes.mjs',
    )
  })
  it('keeps a development folder unchanged', () => {
    expect(resolveBundledPath('/work/motionwright', 'node_modules', 'x')).toBe(
      '/work/motionwright/node_modules/x',
    )
  })
  it('does not touch a folder that merely contains the word asar', () => {
    expect(resolveBundledPath('/work/asar-demo', 'a')).toBe('/work/asar-demo/a')
  })
  it('the unpacked result is no longer inside an archive', () => {
    expect(insideAsar(resolveBundledPath('/r/app.asar', 'node_modules'))).toBe(false)
    expect(insideAsar('/r/app.asar/node_modules')).toBe(true)
  })
})
