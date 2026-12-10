import { describe, expect, it } from 'vitest'
import { ADD_FILE, familyOf, fontBadge, fontOptions, valueFor } from './font-picker'
import type { FontChoices } from './font-picker'

const choices: FontChoices = {
  installed: ['Arial', 'Menlo'],
  catalogue: [{ id: 'lora', family: 'Lora', category: 'serif', licence: 'OFL-1.1' }],
  mine: [{ id: 'f1', family: 'Brand Sans', ext: 'otf', origin: 'upload', file: 'f1.otf' }],
}

describe('font picker options', () => {
  it('has the groups in order and ends with Add another font', () => {
    const out = fontOptions(choices, undefined, undefined)
    const titles = out.map((o) => ('type' in o ? o.title : o.label))
    expect(titles).toEqual([
      'Your fonts',
      'Installed on this computer',
      'Catalogue',
      'Add another font...',
    ])
    expect(out.at(-1)).toMatchObject({ value: ADD_FILE })
  })

  it('shows category and licence on a catalogue font', () => {
    const catalogue = fontOptions(choices, undefined, undefined).find(
      (o) => 'title' in o && o.title === 'Catalogue',
    )
    expect(catalogue && 'options' in catalogue && catalogue.options[0]).toMatchObject({
      value: 'catalogue:Lora',
      description: 'Serif, OFL-1.1',
    })
  })

  it('omits "Your fonts" when there are none', () => {
    const titles = fontOptions({ ...choices, mine: [] }, undefined, undefined).map((o) =>
      'type' in o ? o.title : o.label,
    )
    expect(titles[0]).toBe('Installed on this computer')
  })

  it('selects the family in the group its state says', () => {
    expect(valueFor('arial', { family: 'arial', state: 'installed' }, choices)).toBe(
      'installed:arial',
    )
    expect(
      valueFor('Lora', { family: 'Lora', state: 'embedded', origin: 'catalogue' }, choices),
    ).toBe('catalogue:Lora')
    expect(
      valueFor(
        'Brand Sans',
        { family: 'Brand Sans', state: 'embedded', origin: 'upload' },
        choices,
      ),
    ).toBe('mine:Brand Sans')
    expect(valueFor(undefined, undefined, choices)).toBeUndefined()
  })

  it('keeps a family that is in no list as the current value so the trigger still names it', () => {
    const check = { family: 'Zed', state: 'unusable' as const }
    expect(valueFor('Zed', check, choices)).toBe('current:Zed')
    expect(fontOptions(choices, 'Zed', check)[0]).toMatchObject({
      value: 'current:Zed',
      label: 'Zed',
    })
  })

  it('reads the family of a value, and none for the file item', () => {
    expect(familyOf('catalogue:Source Code Pro')).toBe('Source Code Pro')
    expect(familyOf(ADD_FILE)).toBeUndefined()
  })
})

describe('font badge', () => {
  it('says installed, included with the kit or your file', () => {
    expect(fontBadge({ family: 'A', state: 'installed' })).toBe('Installed')
    expect(fontBadge({ family: 'A', state: 'embedded', origin: 'catalogue' })).toBe(
      'Included with the kit',
    )
    expect(fontBadge({ family: 'A', state: 'embedded', origin: 'upload' })).toBe('Your file')
    expect(fontBadge(undefined)).toBeUndefined()
  })
})
