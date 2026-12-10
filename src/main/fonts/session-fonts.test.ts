import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createSessionFonts } from './session-fonts'
import type { SessionFonts } from './session-fonts'

let root: string
let fonts: SessionFonts
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'mw-fonts-'))
  fonts = createSessionFonts((id) => join(root, id))
})

describe('session fonts', () => {
  it('is empty before anything is added', async () => {
    expect(await fonts.list('s1')).toEqual([])
    expect(await fonts.find('s1', 'Lora')).toBeUndefined()
  })

  it('stores a file and finds it by family, ignoring case', async () => {
    const added = await fonts.add('s1', {
      family: 'Lora',
      ext: 'woff2',
      origin: 'catalogue',
      bytes: Buffer.from('abc'),
    })
    expect(await fonts.find('s1', ' lora ')).toEqual(added)
    expect(await readFile(fonts.pathOf('s1', added), 'utf8')).toBe('abc')
    expect(await fonts.list('s2')).toEqual([])
  })

  it('keeps one file per family: a new file replaces the old one', async () => {
    await fonts.add('s1', {
      family: 'Lora',
      ext: 'woff2',
      origin: 'catalogue',
      bytes: Buffer.from('a'),
    })
    const second = await fonts.add('s1', {
      family: 'Lora',
      ext: 'ttf',
      origin: 'upload',
      bytes: Buffer.from('b'),
    })
    expect(await fonts.list('s1')).toEqual([second])
  })
})
