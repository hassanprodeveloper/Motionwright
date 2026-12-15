import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { DeleteKitModal } from './DeleteKitModal'

const noop = () => undefined

describe('DeleteKitModal', () => {
  it('renders nothing while no kit is asked about', () => {
    expect(
      renderToStaticMarkup(<DeleteKitModal kit={null} onConfirm={noop} onCancel={noop} />),
    ).not.toContain('moves to the trash')
  })
})
