import { describe, expect, it } from 'vitest'
import { DESTINATIONS } from '@shared/generation'
import { destinationSections, kindLabel } from './start-view'

describe('destinationSections', () => {
  it('groups every destination under its kind, once', () => {
    const sections = destinationSections()
    expect(sections.map((s) => s.title)).toEqual(['Video', 'Image', 'Slider', 'PDF'])
    const values = sections.flatMap((s) => s.options.map((o) => o.value))
    expect(values.sort()).toEqual(DESTINATIONS.map((d) => d.id).sort())
  })
  it('labels kinds', () => {
    expect(kindLabel('slider')).toBe('Slider')
  })
})
