import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { tmpData } from '../sessions/fakes'
import { LEGACY_FOLDERS, WIPE_MARKER, wipeLegacyData } from './legacy-wipe'

let data: string
const exists = (p: string) =>
  stat(p).then(
    () => true,
    () => false,
  )
beforeEach(async () => {
  data = await tmpData()
})

describe('AC-17 legacy wipe', () => {
  it("AC-17 deletes the old folders once, keeps sessions/ and W5's kits/, writes the marker", async () => {
    for (const f of LEGACY_FOLDERS) {
      await mkdir(join(data, f, 'x'), { recursive: true })
      await writeFile(join(data, f, 'x', 'a.json'), '{}')
    }
    await mkdir(join(data, 'sessions'), { recursive: true })
    await mkdir(join(data, 'kits'), { recursive: true })
    await writeFile(join(data, 'kits', 'k.json'), '{}')
    expect(await wipeLegacyData(data)).toBe(true)
    expect(await exists(join(data, 'kits', 'k.json'))).toBe(true)
    for (const f of LEGACY_FOLDERS) expect(await exists(join(data, f))).toBe(false)
    expect(await exists(join(data, 'sessions'))).toBe(true)
    expect((await readFile(join(data, WIPE_MARKER), 'utf8')).length).toBeGreaterThan(0)
  })
  it('AC-17 never runs again once the marker exists', async () => {
    expect(await wipeLegacyData(data)).toBe(true)
    await mkdir(join(data, 'generations'), { recursive: true })
    expect(await wipeLegacyData(data)).toBe(false)
    expect(await exists(join(data, 'generations'))).toBe(true)
  })
})
