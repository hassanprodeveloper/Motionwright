import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { VOICE_SAMPLES } from '@shared/voice-samples'
import { createStateStore } from '../../modules/state'
import { createVoicesService } from '../../voices/service'
import { makeZip } from '../../voices/zip-fixture'
import { voicesHandlers } from './voices'

describe('voices:importPack', () => {
  it('imports, re-checks the modules and returns the count', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mw-vh-'))
    const toolsDir = join(dir, 'tools')
    const zip = join(dir, 'p.zip')
    await makeZip(zip, { 'details.md': '#', [VOICE_SAMPLES[0]!.file]: 'x' })
    const recheckAll = vi.fn(async () => [])
    const handlers = voicesHandlers(
      createVoicesService({ toolsDir, state: createStateStore(toolsDir), modules: { recheckAll } }),
    )
    expect(await handlers['voices:importPack']({ path: zip })).toEqual({ imported: 1 })
    expect(recheckAll).toHaveBeenCalledOnce()
  })
})
