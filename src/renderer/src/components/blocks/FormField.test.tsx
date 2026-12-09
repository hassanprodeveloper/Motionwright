import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { FormField as FormFieldType } from '@shared/blocks'
import { FormField } from './FormField'

const voice = (values: string[]): FormFieldType => ({
  kind: 'select',
  name: 'voice',
  label: 'Voice',
  options: values.map((value) => ({ value, label: value || 'No voiceover' })),
})
const html = (field: FormFieldType) =>
  renderToStaticMarkup(<FormField field={field} value="" onChange={() => undefined} />)

describe('FormField voice picker', () => {
  it('adds the sample picker next to a voice select that lists sample voices', () => {
    expect(html(voice(['', 'af_heart', 'sample:arlo']))).toContain('Choose a sample voice')
  })
  it('leaves other selects and a voice select without samples as they were', () => {
    expect(html(voice(['', 'af_heart']))).not.toContain('Choose a sample voice')
    expect(html({ ...voice(['sample:arlo']), name: 'music' })).not.toContain(
      'Choose a sample voice',
    )
  })
})
