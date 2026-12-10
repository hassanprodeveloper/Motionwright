import { describe, expect, it } from 'vitest'
import type { AttachmentRef } from '@shared/attachments'
import { createFakeEngine } from '../../engine/fake'
import { createRunnerRig } from './test-setup'

const ref = (id: string): AttachmentRef => ({
  id,
  name: 'logo.png',
  mime: 'image/png',
  bytes: 10,
  width: 4,
  height: 4,
  sha256: 'a'.repeat(64),
  file: `attachments/${id}.png`,
  source: 'upload',
})

describe('turn runner user block attachments (spec 047)', () => {
  it('the user text block carries the resolved AttachmentRefs', async () => {
    const id = '11111111-1111-4111-8111-111111111111'
    const rig = await createRunnerRig(() => createFakeEngine([{ stream: 'ok' }]), {
      attachmentRefs: async (_sid, ids) => ids.map(ref),
    })
    const s = await rig.newSession()
    await rig.runner.send(s.id, { text: 'use this', imageIds: [id] }, 'queue')
    await rig.runner.idle(s.id)
    expect(rig.chat.blocks(s.id)[0]).toMatchObject({ role: 'user', attachments: [ref(id)] })
  })

  it('a failing resolver still records the block, without attachments', async () => {
    const rig = await createRunnerRig(() => createFakeEngine([{ stream: 'ok' }]), {
      attachmentRefs: async () => {
        throw new Error('gone')
      },
    })
    const s = await rig.newSession()
    await rig.runner.send(s.id, { text: 'hi', imageIds: ['x'] }, 'queue')
    await rig.runner.idle(s.id)
    const first = rig.chat.blocks(s.id)[0]
    expect(first).toMatchObject({ role: 'user', text: 'hi' })
    expect(first).not.toHaveProperty('attachments')
  })
})
