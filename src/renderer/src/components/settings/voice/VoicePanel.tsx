import type { ReactNode } from 'react'
import { Text } from '@astryxdesign/core/Text'

/** Settings > Voice (spec 057), laid out like Orca's Voice pane. Filled in by slice 1. */
export function VoicePanel(): ReactNode {
  return <Text type="supporting">Voice dictation settings.</Text>
}
