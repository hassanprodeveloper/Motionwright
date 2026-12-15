import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { DeleteKitModal } from './DeleteKitModal'

const noop = () => undefined

describe('DeleteKitModal', () => {
  it('names the kit and offers Delete and Cancel', () => {
    const html = renderToStaticMarkup(
      <DeleteKitModal kit={{ id: 'k1', name: 'Acme' }} onConfirm={noop} onCancel={noop} />,
    )
    expect(html).toContain('Delete “Acme”?')
    expect(html).toContain('moves to the trash')
    expect(html).toMatch(/>Delete</)
    expect(html).toMatch(/>Cancel</)
  })
})
