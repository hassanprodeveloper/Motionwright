import type { ReactNode } from 'react'
import type { Mention } from '@shared/elements'
import { invoke } from '../../lib/ipc'
import { AudioPreview } from '../AudioPreview'

/** Spec 064: plays the voice element a sent message mentions (the user's voiceover), through `app-media://`. */
export function VoiceMentionPlay({ mention }: { mention: Mention }): ReactNode {
  const getUrl = async (): Promise<string | null> => {
    const voices = await invoke('elements:list', { kind: 'voice' })
    return voices.find((v) => v.id === mention.id)?.url ?? null
  }
  return <AudioPreview label={mention.name} getUrl={getUrl} />
}
