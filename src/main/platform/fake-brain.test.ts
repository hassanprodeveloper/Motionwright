import { describe, expect, it } from 'vitest'
import { runBrainContract } from './contract-brain'
import { createFakeBrain } from './fake-brain'

runBrainContract('Fake', () => createFakeBrain())

describe('Fake brain', () => {
  it('records the checks it was asked to run', () => {
    const brain = createFakeBrain()
    brain.check({ destination: 'youtube-short', title: 'Hi' })
    expect(brain.calls).toEqual([{ destination: 'youtube-short', title: 'Hi' }])
  })
})
