import { describe, expect, it } from 'vitest'
import { fakeCtx } from '../studio/fakes'
import { libraryElements } from './fakes'
import { RecordingPayload } from './schemas'
import { useRecording } from './use-recording'

describe('audio_use_recording (spec 052)', () => {
  it('AC-33: queues a waited-on audio.recording job for a voice element and returns queued', async () => {
    const ctx = await fakeCtx({}, { elements: libraryElements() })
    const raw = {
      title: 'My take',
      recording: { id: 'rec-1', kind: 'voice' },
      script: 'Hello there.',
    }
    const out = await useRecording.run(useRecording.input.parse(raw), ctx)
    expect(out.status).toBe('queued')
    const job = ctx.queued[0]
    expect(job).toMatchObject({
      lane: 'audio',
      kind: 'audio.recording',
      waitedOn: true,
      sessionId: ctx.session.id,
    })
    expect(RecordingPayload.parse(job?.payload)).toMatchObject({
      recording: { id: 'rec-1' },
      script: 'Hello there.',
    })
  })

  it('AC-33: a recording that is not in the library is an error and queues nothing', async () => {
    const ctx = await fakeCtx({}, { elements: libraryElements() })
    const out = await useRecording.run(
      useRecording.input.parse({ recording: { id: 'gone', kind: 'voice' } }),
      ctx,
    )
    expect(out.status).toBe('error')
    expect(ctx.queued).toHaveLength(0)
  })
})
