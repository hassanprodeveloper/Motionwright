import { describe, expect, it } from 'vitest'
import { fakeRunnerDeps, fakeToolDeps } from '../../../tools/packs/audio/fakes'
import { FAKE_MODULES } from '../../../verify/testing/fake-host'
import { buildKit, finishJobs, load, run } from './eval-kit'

describe('eval: audio voiceover (spec 046)', () => {
  it('a voiceover job speaks with the fake voice, saves an audio output and resumes the session', async () => {
    const spoken: string[] = []
    const packPorts = { audio: { tools: fakeToolDeps(), runners: fakeRunnerDeps(spoken) } }
    const kit = await buildKit(
      (_t, i) =>
        i === 0
          ? [
              load('audio_voiceover'),
              run('audio_voiceover', {
                title: 'Launch narration',
                script: 'Hello there. Welcome to the launch.',
                voice: 'af_heart',
              }),
              { stream: 'Recording the voiceover.' },
            ]
          : [{ stream: 'The voiceover is ready.' }],
      {
        packPorts,
        modules: {
          pathOf: async (m) =>
            m === 'speech-runtime' || m === 'kokoro-voices' ? '/fake/' + m : FAKE_MODULES[m],
        },
      },
    )
    const id = await kit.create('Add a voiceover')
    await finishJobs(kit, id, 2)

    expect(spoken).toEqual(['speak:af_heart:1'])
    const [job] = await kit.harness.queue.list({ sessionId: id })
    expect(job).toMatchObject({ kind: 'audio.voiceover', lane: 'audio', status: 'done' })
    const [out] = await kit.harness.outputs.list(id)
    expect(out).toMatchObject({ kind: 'audio', title: expect.stringContaining('Launch') })
    expect(out?.versions[0]?.files.map((f) => f.split('/').at(-1))).toEqual(
      expect.arrayContaining(['voiceover.wav', 'timings.json']),
    )
    expect(kit.fake.turns[1]?.prompt).toContain('<background-result>')
    expect(kit.fake.turns[1]?.prompt).toContain('Hello there.')
  })
})
