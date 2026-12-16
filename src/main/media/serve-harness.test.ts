import { mkdir, symlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { attachmentMediaUrl, elementMediaUrl, outputMediaUrl } from '@shared/assets/media-url'
import { SID, makeKit } from '../assets/test-kit'
import type { Kit } from '../assets/test-kit'
import { resolveW7File, w7TypeOf } from './serve-harness'

const OID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const EID = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'

let kit: Kit
beforeEach(async () => {
  kit = await makeKit()
})
afterEach(() => kit.cleanup())

const put = async (rel: string) => {
  const path = join(kit.dataDir, rel)
  await mkdir(join(path, '..'), { recursive: true })
  await writeFile(path, 'x')
  return path
}
const resolve = (url: string) => resolveW7File(kit.dataDir, new URL(url))

describe('AC-38 app-media addresses for outputs, elements and attachments', () => {
  it('builds encoded URLs', () => {
    expect(outputMediaUrl(SID, OID, 'v2/my thumb.png')).toBe(
      `app-media://output/${SID}/${OID}/v2/my%20thumb.png`,
    )
    expect(elementMediaUrl(EID, 'logo #1.svg')).toBe(`app-media://element/${EID}/logo%20%231.svg`)
    expect(attachmentMediaUrl(SID, 'attachments/a.png')).toBe(`app-media://attachment/${SID}/a.png`)
  })

  it('resolves files inside their jail', async () => {
    const o = await put(`sessions/${SID}/outputs/${OID}/v2/my thumb.png`)
    const e = await put(`library/logo/${EID}/logo.svg`)
    const a = await put(`sessions/${SID}/attachments/a.png`)
    expect(await resolve(outputMediaUrl(SID, OID, 'v2/my thumb.png'))).toBe(o)
    expect(await resolve(elementMediaUrl(EID, 'logo.svg'))).toBe(e)
    expect(await resolve(attachmentMediaUrl(SID, 'attachments/a.png'))).toBe(a)
  })

  it('refuses escapes, records, non-uuids (pack elements use voice-sample), other extensions and symlinks out', async () => {
    await put(`sessions/${SID}/outputs/${OID}/output.json`)
    await put(`library/logo/${EID}/element.json`)
    await put('secret.png')
    // These exist, so only the rules (not a missing file) can refuse them.
    await put(`sessions/not-a-uuid/outputs/${OID}/v1/a.png`)
    await put(`sessions/${SID}/attachments/a.json`)
    await put('library/voice/pack-arlo/arlo.wav')
    await put(`sessions/${SID}/outputs/${OID}/v1/doc.pdf`)
    await mkdir(join(kit.dataDir, `sessions/${SID}/outputs/${OID}/v1`), { recursive: true })
    await symlink(
      join(kit.dataDir, 'secret.png'),
      join(kit.dataDir, `sessions/${SID}/outputs/${OID}/v1/link.png`),
    )
    for (const bad of [
      `app-media://output/${SID}/${OID}/output.json`,
      `app-media://output/${SID}/${OID}/v1/..%2F..%2Foutput.json`,
      `app-media://output/${SID}/${OID}/v1/link.png`,
      `app-media://output/not-a-uuid/${OID}/v1/a.png`,
      `app-media://element/${EID}/element.json`,
      `app-media://attachment/${SID}/a.json`,
      'app-media://element/pack-arlo/arlo.wav',
      `app-media://output/${SID}/${OID}/v1/doc.pdf`,
    ])
      expect(await resolve(bad)).toBeUndefined()
  })

  it('types by extension', () => {
    expect(w7TypeOf('a.svg')).toBe('image/svg+xml')
    expect(w7TypeOf('a.woff2')).toBe('font/woff2')
    expect(w7TypeOf('a.json')).toBeUndefined()
  })
})

describe('spec 062 progress frames', () => {
  it('maps progress/<sid>/<file.png> into the session progress folder', async () => {
    const file = await put(`sessions/${SID}/progress/a.png`)
    expect(await resolve(`app-media://progress/${SID}/a.png`)).toBe(file)
  })
  it('refuses other extensions, traversal and nested names', async () => {
    await put(`sessions/${SID}/progress/a.svg`)
    for (const u of [`${SID}/a.svg`, `${SID}/..%2Fa.png`, `${SID}/x/a.png`])
      expect(await resolve(`app-media://progress/${u}`)).toBeUndefined()
  })
})
