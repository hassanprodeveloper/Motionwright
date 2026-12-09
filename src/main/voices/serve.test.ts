import { mkdir, mkdtemp, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { VOICE_SAMPLES } from '@shared/voice-samples'
import { serveMedia } from '../media/serve'
import { voicePackDir } from './pack'

const sample = VOICE_SAMPLES[0]!
let tools: string
const get = (path: string, init?: RequestInit) =>
  serveMedia(
    '/nowhere',
    new Request(`app-media://voice-sample/${path}`, init),
    undefined,
    undefined,
    undefined,
    tools,
  )

beforeEach(async () => {
  tools = await mkdtemp(join(tmpdir(), 'mw-vs-'))
  await mkdir(voicePackDir(tools), { recursive: true })
  await writeFile(join(voicePackDir(tools), sample.file), 'wav-bytes')
  await writeFile(join(voicePackDir(tools), 'details.md'), '# x')
  await writeFile(join(tools, 'secret.wav'), 'secret')
  await symlink(join(tools, 'secret.wav'), join(voicePackDir(tools), VOICE_SAMPLES[1]!.file))
})

describe('app-media voice samples', () => {
  it('serves a catalogue sample as audio with range support', async () => {
    const res = await get(sample.id)
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toBe('audio/wav')
    expect(await res.text()).toBe('wav-bytes')
    expect((await get(sample.id, { headers: { range: 'bytes=0-2' } })).status).toBe(206)
  })

  it('refuses non-catalogue ids, traversal, files outside the catalogue, bad methods and no root', async () => {
    for (const bad of [
      'details.md',
      'zz',
      '..%2Fsecret',
      '../secret',
      '%2e%2e',
      `${sample.id}/x`,
      'unknown-voice',
      VOICE_SAMPLES[1]!.id,
    ])
      expect((await get(bad)).status, bad).toBe(404)
    expect((await get(sample.id, { method: 'POST' })).status).toBe(405)
    const noRoot = await serveMedia('/n', new Request(`app-media://voice-sample/${sample.id}`))
    expect(noRoot.status).toBe(404)
  })

  it('is 404 when the pack is not installed', async () => {
    tools = await mkdtemp(join(tmpdir(), 'mw-vs-empty-'))
    expect((await get(sample.id)).status).toBe(404)
  })
})
