import type { ModuleView } from '@shared/modules'
import { formatBytes, progressPercent } from './modules-view'

export type VoicePackKind = 'missing' | 'downloading' | 'installed' | 'failed' | 'skipped'
export type VoicePackActionId = 'download' | 'cancel' | 'import' | 'skip'
export type VoicePackAction = { id: VoicePackActionId; label: string }

export type VoicePackView = {
  kind: VoicePackKind
  title: string
  copy: string
  facts: { label: string; value: string }[]
  /** Shown whenever the manifest licence says rights are unconfirmed; never hidden. */
  rightsNote?: string
  actions: VoicePackAction[]
  percent?: number
  error?: string
  /** First-run emphasis: neither installed, running nor skipped. */
  isProminent: boolean
  isImporting: boolean
}

type Options = { skipped: boolean; importError?: string; isImporting?: boolean }

const DOWNLOAD: VoicePackAction = { id: 'download', label: 'Download voice pack' }
const RETRY: VoicePackAction = { id: 'download', label: 'Try again' }
const IMPORT: VoicePackAction = { id: 'import', label: 'Import from a file' }
const SKIP: VoicePackAction = { id: 'skip', label: 'Skip, I will use my own voices' }

const COPY =
  'The voice pack is optional: 70 sample voices to choose from. Voices play only after you install it, and you can add your own voices later.'

/** What the Setup "Voice pack" card shows for each state (spec 038). Pure, so every state is tested. */
export function voicePackView(m: ModuleView, options: Options): VoicePackView {
  const { skipped, importError, isImporting = false } = options
  const error = importError ?? m.error
  const isUnconfirmed = /unconfirmed/i.test(m.license)
  const common = {
    title: m.name,
    facts: [
      { label: 'Size', value: m.sizeBytes > 0 ? formatBytes(m.sizeBytes) : 'Included' },
      { label: 'Licence', value: m.license },
    ],
    rightsNote: isUnconfirmed
      ? 'Rights to publish these samples are not confirmed yet. Use them for your own review until they are.'
      : undefined,
    isImporting,
  }
  const download = m.state === 'unavailable' ? [] : [DOWNLOAD]
  if (m.state === 'ready')
    return {
      ...common,
      kind: 'installed',
      copy: 'Installed. Voice cards can now play their samples.',
      actions: [],
      isProminent: false,
    }
  if (m.state === 'downloading' || m.state === 'installing')
    return {
      ...common,
      kind: 'downloading',
      copy: m.state === 'installing' ? 'Unpacking the voices…' : 'Downloading the voices…',
      actions: m.state === 'downloading' ? [{ id: 'cancel', label: 'Cancel' }] : [],
      percent: m.state === 'downloading' ? progressPercent(m.progress) : undefined,
      isProminent: false,
    }
  if (error || m.state === 'broken')
    return {
      ...common,
      kind: 'failed',
      copy: COPY,
      error: error ?? 'The installed voice pack is damaged.',
      actions: [...(m.state === 'unavailable' ? [] : [RETRY]), IMPORT, SKIP],
      isProminent: !skipped,
    }
  if (skipped)
    return {
      ...common,
      kind: 'skipped',
      copy: 'Skipped. You will use your own voices. You can get the pack here or in Storage any time.',
      actions: [...download, IMPORT],
      isProminent: false,
    }
  return {
    ...common,
    kind: 'missing',
    copy: COPY,
    actions: [...download, IMPORT, SKIP],
    isProminent: true,
  }
}
