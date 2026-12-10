import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { contactSheetPath } from './contact-sheet'

describe('AC-35 contact sheet path', () => {
  it('lives under the session verify folder per output version', () => {
    expect(contactSheetPath('/s', 'o', 'v2')).toBe(
      join('/s', 'verify', 'o', 'v2', 'contact-sheet.png'),
    )
  })
})
