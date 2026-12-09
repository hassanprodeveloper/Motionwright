import { mkdtemp, readFile, readdir, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { VOICE_SAMPLES } from '@shared/voice-samples'
import { createStateStore } from '../modules/state'
import { importVoicePack } from './import'
import { samplePath, voicePackDir } from './pack'
import { makeZip } from './zip-fixture'

let dir: string
let toolsDir: string
const a = VOICE_SAMPLES[0]!
const b = VOICE_SAMPLES[1]!

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'mw-imp-'))
  toolsDir = join(dir, 'tools')
})

const run = (zip: string, maxBytes?: number) =>
  importVoicePack({ zipPath: zip, toolsDir, state: createStateStore(toolsDir), maxBytes })

describe('importVoicePack', () => {
  it('extracts a valid pack, counts samples and marks the module installed', async () => {
    const zip = join(dir, 'ok.zip')
    await makeZip(zip, { 'details.md': '# d', [a.file]: 'A', [b.file]: 'B' })
    expect(await run(zip)).toEqual({ imported: 2 })
    expect(await readFile(samplePath(toolsDir, a.id)!, 'utf8')).toBe('A')
    const state = await createStateStore(toolsDir).load()
    expect(state.installed['voice-pack']).toEqual({
      version: '1.0.0',
      binPath: join(voicePackDir(toolsDir), 'details.md'),
    })
    expect(await stat(join(voicePackDir(toolsDir), 'details.md'))).toBeTruthy()
  })

  it.each([
    ['zip slip', { '../evil.wav': 'x' }],
    ['nested zip slip', { 'a/../../evil.wav': 'x' }],
    ['absolute path', { '/etc/evil.wav': 'x' }],
    ['not in the catalogue', { 'Unknown.wav': 'x' }],
    ['a folder path', { 'sub/Arlo.wav': 'x' }],
    ['another file type', { 'run.sh': 'x' }],
    ['no samples at all', { 'details.md': '#' }],
    ['no details.md', { [a.file]: 'x' }],
  ])('rejects %s and writes nothing', async (_n, entries) => {
    const zip = join(dir, 'bad.zip')
    await makeZip(zip, entries)
    await expect(run(zip)).rejects.toThrow(/voice pack/i)
    expect(await readdir(dir)).not.toContain('evil.wav')
    await expect(stat(join(toolsDir, 'voice-pack'))).rejects.toThrow()
    expect((await createStateStore(toolsDir).load()).installed).toEqual({})
  })

  it('rejects a file over the size cap and a file that is not a zip', async () => {
    const zip = join(dir, 'big.zip')
    await makeZip(zip, { [a.file]: 'x'.repeat(200) })
    await expect(run(zip, 100)).rejects.toThrow(/too large/i)
    const junk = join(dir, 'junk.zip')
    await writeFile(junk, 'not a zip at all')
    await expect(run(junk)).rejects.toThrow(/voice pack/i)
  })
})
