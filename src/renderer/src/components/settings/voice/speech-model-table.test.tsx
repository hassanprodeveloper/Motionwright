import type { SpeechModelState } from '@shared/ipc/harness/contract-dictation'
import type { SpeechModelManifest } from '@shared/dictation/types'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SpeechModelRow } from './SpeechModelRow'

const noop = (): void => {}
const model = (extra: Partial<SpeechModelManifest> = {}): SpeechModelManifest => ({
  id: 'm1',
  label: 'Parakeet',
  description: 'Fast.',
  type: 'transducer',
  provider: 'local',
  language: 'en',
  languages: ['en'],
  sampleRate: 16000,
  sizeBytes: 640_000_000,
  streaming: false,
  ...extra,
})
const row = (state: SpeechModelState | undefined, m = model()) => ({
  manifest: m,
  state,
  quality: { kind: 'unmeasured' } as const,
})
const actions = {
  deleting: false,
  onUse: noop,
  onDownload: noop,
  onCancel: noop,
  onDelete: noop,
  onSetUpCloud: noop,
}
const html = (node: React.ReactNode): string => renderToStaticMarkup(node)

describe('SpeechModelRow', () => {
  it('offers Download for a model that is not on disk', () => {
    const out = html(
      <SpeechModelRow
        row={row({ id: 'm1', status: 'not-downloaded' })}
        active={false}
        {...actions}
      />,
    )
    expect(out).toContain('Parakeet')
    expect(out).toContain('Fast.')
    expect(out).toContain('Download')
    expect(out).toContain('640 MB')
  })
  it('shows progress with Cancel while downloading', () => {
    const out = html(
      <SpeechModelRow
        row={row({ id: 'm1', status: 'downloading', progress: 0.5 })}
        active={false}
        {...actions}
      />,
    )
    expect(out).toContain('Downloading, 320 of 640 MB (50%)')
    expect(out).toContain('Cancel')
  })
  it('marks the selected ready model In use with a delete button', () => {
    const out = html(
      <SpeechModelRow row={row({ id: 'm1', status: 'ready' })} active {...actions} />,
    )
    expect(out).toContain('✓ In use')
    expect(out).toContain('Delete Parakeet')
  })
  it('a ready model that is not selected offers Use and is a clickable row (Orca)', () => {
    const out = html(
      <SpeechModelRow row={row({ id: 'm1', status: 'ready' })} active={false} {...actions} />,
    )
    expect(out).toContain('tabindex="0"')
    expect(out).toContain('>Use<')
    expect(out).not.toContain('✓ In use')
  })
  it('asks cloud models for a key or setup', () => {
    const openai = model({
      id: 'o',
      provider: 'openai',
      label: 'GPT Transcribe',
      sizeBytes: undefined,
    })
    expect(
      html(<SpeechModelRow row={row(undefined, openai)} active={false} {...actions} />),
    ).toContain('Add API key')
    const compat = model({ id: 'c', provider: 'openai-compatible', sizeBytes: undefined })
    expect(
      html(<SpeechModelRow row={row(undefined, compat)} active={false} {...actions} />),
    ).toContain('Set up')
  })
  it('lists a retired model only to delete it', () => {
    const out = html(
      <SpeechModelRow
        row={{ manifest: model(), state: { id: 'm1', status: 'ready' }, quality: null }}
        active={false}
        {...actions}
      />,
    )
    expect(out).toContain('No longer offered')
    expect(out).toContain('Delete')
  })
})
