import { describe, expect, it } from 'vitest'
import { createRunnerRegistry } from './registry'
import { controlledRunner } from './test-kit'

describe('AC-22 runner registry maps job kinds to runners', () => {
  it('finds a runner by kind and lists kinds', () => {
    const a = controlledRunner('video.render', 'render')
    const b = controlledRunner('image.export', 'still')
    const reg = createRunnerRegistry([a, b])
    expect(reg.get('video.render')).toBe(a)
    expect(reg.get('nope.nothing')).toBeUndefined()
    expect(reg.kinds().sort()).toEqual(['image.export', 'video.render'])
  })

  it('throws when two runners claim the same kind', () => {
    expect(() =>
      createRunnerRegistry([controlledRunner('video.render'), controlledRunner('video.render')]),
    ).toThrow(/video\.render/)
  })
})
