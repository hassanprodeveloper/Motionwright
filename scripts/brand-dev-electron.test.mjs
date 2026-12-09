import { describe, expect, it } from 'vitest'
import { brandPlist } from './brand-dev-electron.mjs'

const plist = `<dict>
	<key>CFBundleName</key>
	<string>Electron</string>
	<key>CFBundleDisplayName</key>
	<string>Electron</string>
	<key>CFBundleVersion</key>
	<string>1</string>
</dict>`

describe('brandPlist', () => {
  it('renames the app and leaves other keys alone', () => {
    const out = brandPlist(plist)
    expect(out).toContain('<key>CFBundleName</key>\n\t<string>Motionwright</string>')
    expect(out).toContain('<key>CFBundleDisplayName</key>\n\t<string>Motionwright</string>')
    expect(out).toContain('<string>1</string>')
  })
  it('is idempotent', () => {
    expect(brandPlist(brandPlist(plist))).toBe(brandPlist(plist))
  })
})
