import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { VOICE_SAMPLES } from '@shared/voice-samples'
import { installedSamples, isPackInstalled } from './installed'
import { VOICE_PACK_BIN, voicePackDir } from './pack'

describe('installed voice samples', () => {
  it('is empty until the pack anchor file exists', async () => {
    const tools = await mkdtemp(join(tmpdir(), 'mw-inst-'))
    expect(await isPackInstalled(tools)).toBe(false)
    expect(await installedSamples(tools)).toEqual([])
  })
  it('lists the whole catalogue once the pack is installed', async () => {
    const tools = await mkdtemp(join(tmpdir(), 'mw-inst-'))
    const bin = join(voicePackDir(tools), VOICE_PACK_BIN)
    await mkdir(dirname(bin), { recursive: true })
    await writeFile(bin, 'x')
    expect(await isPackInstalled(tools)).toBe(true)
    expect(await installedSamples(tools)).toEqual([...VOICE_SAMPLES])
  })
})
