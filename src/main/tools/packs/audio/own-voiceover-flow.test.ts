import { describe, expect, it } from 'vitest'
import { createTurnInputResolver } from '../../../elements/turn-input'
import { fakeCtx } from '../studio/fakes'
import { libraryElements } from './fakes'
import { RecordingPayload } from './schemas'
import { useRecording } from './use-recording'

/** Spec 064 AC-8: an imported voice, mentioned in the message, reaches audio_use_recording and its job. */
describe('own voiceover flow (spec 064)', () => {
  it('a mentioned voice becomes a reference the agent can pass to audio_use_recording', async () => {
    const [voice] = libraryElements()
    if (!voice) throw new Error('fixture missing')
    const resolve = createTurnInputResolver({
      attachments: { resolve: async () => [], modelImages: async () => [] },
      elements: { resolveMentions: async () => [{ element: voice, path: '/abs/rec-1.m4a' }] },
    })
    const turn = await resolve('s', {
      text: 'make a 30 s video to @My narration',
      mentions: [{ id: voice.id, kind: 'voice', name: voice.name }],
    })
    expect(turn.text).toContain(`- @My narration: voice element ${voice.id}`)
    expect(turn.text).not.toContain('/abs/')

    const ctx = await fakeCtx({}, { elements: libraryElements() })
    const out = await useRecording.run(
      useRecording.input.parse({
        title: 'Narration',
        recording: { id: voice.id, kind: 'voice' },
        script: 'Welcome to the launch.',
      }),
      ctx,
    )
    expect(out.status).toBe('queued')
    expect(RecordingPayload.parse(ctx.queued[0]?.payload)).toMatchObject({
      recording: { id: voice.id },
      script: 'Welcome to the launch.',
    })
  })
})
