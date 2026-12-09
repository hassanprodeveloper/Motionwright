import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { ModuleView } from '@shared/modules'
import { VOICE_SLOW_NOTICE } from '@shared/voice-notices'
import { ModuleRow } from './ModuleRow'

const noop = () => undefined
const view = (id: string): ModuleView => ({
  id,
  name: id,
  purpose: 'Does a thing.',
  version: '1',
  license: 'MIT',
  required: false,
  sizeBytes: 10,
  state: 'missing',
})
const html = (id: string) =>
  renderToStaticMarkup(
    <ModuleRow module={view(id)} onInstall={noop} onRepair={noop} onCancel={noop} />,
  )

describe('ModuleRow', () => {
  it('warns about minutes on the voice engine card only', () => {
    expect(html('voice-engine')).toContain(VOICE_SLOW_NOTICE)
    expect(html('ffmpeg')).not.toContain(VOICE_SLOW_NOTICE)
  })
})
