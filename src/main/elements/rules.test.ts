import { describe, expect, it } from 'vitest'
import { IMPORT_RULES } from '@shared/assets/library'
import { pngBytes } from '../assets/test-kit'
import { checkImport, nameFromFile } from './rules'

const facts = (name: string, head: Buffer, bytes = head.length) => ({ name, head, bytes })
const audio =
  (seconds: number, hasAudio = true) =>
  async () => ({ seconds, hasAudio, hasVideo: false })
const noProbe = async () => ({ seconds: 0, hasAudio: false, hasVideo: false })

describe('AC-18 import rules per kind, refusals with a reason', () => {
  it('accepts a real png as an image', async () => {
    expect(await checkImport('image', facts('a.png', pngBytes()), noProbe)).toEqual({ ok: true })
  })

  it('refuses a wrong extension and names the allowed types', async () => {
    const r = await checkImport('font', facts('a.png', pngBytes()), noProbe)
    expect(r).toEqual({ ok: false, reason: expect.stringMatching(/a\.png.*ttf, otf or woff2/i) })
  })

  it('refuses bytes that do not match the name (a text file called .png)', async () => {
    const r = await checkImport('image', facts('a.png', Buffer.from('hello')), noProbe)
    expect(r.ok).toBe(false)
  })

  it('refuses a file over the size limit of its kind', async () => {
    const r = await checkImport(
      'logo',
      facts('a.png', pngBytes(), IMPORT_RULES.logo.maxBytes + 1),
      noProbe,
    )
    expect(r).toEqual({ ok: false, reason: expect.stringMatching(/larger than 5 MB/i) })
  })

  it('refuses an svg logo with a script in it', async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>x</script></svg>')
    expect((await checkImport('logo', facts('l.svg', svg), noProbe)).ok).toBe(false)
  })

  it('probes audio: no sound or too long is refused, the length is returned', async () => {
    const head = Buffer.from('ID3')
    expect(await checkImport('music', facts('m.mp3', head), audio(90))).toEqual({
      ok: true,
      seconds: 90,
    })
    expect((await checkImport('music', facts('m.mp3', head), audio(90, false))).ok).toBe(false)
    const long = await checkImport('voice', facts('v.mp3', head), audio(16 * 60))
    expect(long).toEqual({ ok: false, reason: expect.stringMatching(/longer than 15 minutes/i) })
  })

  it('names come from the file name without extension, trimmed to 60', () => {
    expect(nameFromFile('  Brand logo.svg')).toBe('Brand logo')
    expect(nameFromFile(`${'x'.repeat(70)}.png`)).toHaveLength(60)
    expect(nameFromFile('.png')).toBe('Untitled')
  })
})
