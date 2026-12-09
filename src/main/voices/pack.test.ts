import { copyFile, mkdir, mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { VOICE_SAMPLES } from '@shared/voice-samples'
import { createRun } from '../claude/probe'
import { loadManifests } from '../modules/registry'
import { createModuleService } from '../modules/service'
import { createStateStore } from '../modules/state'
import { makeZip } from './zip-fixture'
import { samplePath, voicePackDir } from './pack'

describe('voice pack paths', () => {
  it('puts the pack under the tools folder, by module version', () => {
    expect(voicePackDir('/t')).toBe(join('/t', 'voice-pack', '1.0.0'))
  })
  it('joins only catalogue samples and never a user path', () => {
    const first = VOICE_SAMPLES[0]!
    expect(samplePath('/t', first.id)).toBe(join('/t', 'voice-pack', '1.0.0', first.file))
    expect(samplePath('/t', '../../etc/passwd')).toBeUndefined()
    expect(samplePath('/t', 'nope')).toBeUndefined()
  })
})

describe('voice pack install through the module pipeline', () => {
  it('downloads, unpacks into the tools folder and ends ready', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-vpi-'))
    const toolsDir = join(dir, 'tools')
    const zip = join(dir, 'p.zip')
    const first = VOICE_SAMPLES[0]!
    await makeZip(zip, { 'details.md': '# d', [first.file]: 'RIFF' })
    const service = createModuleService({
      manifests: loadManifests().filter((m) => m.id === 'voice-pack'),
      toolsDir,
      platform: 'darwin',
      arch: 'arm64',
      state: createStateStore(toolsDir),
      run: createRun(5_000),
      freeDiskBytes: async () => 1e12,
      bundledTarget: (_p, bin) => ({ file: bin, args: [] }),
      onChange: () => undefined,
      download: async ({ dest }) => {
        await mkdir(join(toolsDir, '_downloads'), { recursive: true })
        await copyFile(zip, dest)
      },
    })
    expect((await service.install('voice-pack')).state).toBe('ready')
    expect(await readFile(samplePath(toolsDir, first.id)!, 'utf8')).toBe('RIFF')
  })
})
