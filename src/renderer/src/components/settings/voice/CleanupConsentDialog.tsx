// Adapted from Orca src/renderer/src/components/settings/voice/VoiceCleanupConsentDialog.tsx (MIT, © 2026 Lovecast Inc.).
import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Text } from '@astryxdesign/core/Text'
import { AppModal } from '../../AppModal'

const ROWS = [
  ['Sent', 'The dictated text, your vocabulary and your instructions.'],
  ['Not sent', 'Audio, files, or what’s on screen.'],
  ['Goes to', 'Anthropic, through Claude on this computer. Counts toward your Claude plan.'],
  ['Wait', 'Text lands a few seconds later.'],
] as const

/** Asked before dictated text first goes to Claude. */
export function CleanupConsentDialog(props: {
  isOpen: boolean
  onCancel: () => void
  onConfirm: () => void
}): ReactNode {
  const { isOpen, onCancel, onConfirm } = props
  return (
    <AppModal
      isOpen={isOpen}
      onClose={onCancel}
      title="Turn on AI cleanup?"
      footer={
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--spacing-2)' }}>
          <Button label="Cancel" onClick={onCancel} />
          <Button label="Turn on" variant="primary" onClick={onConfirm} />
        </div>
      }
    >
      <Text type="supporting" color="secondary">
        After each dictation, Motionwright sends the text to Claude to tidy it before it lands.
      </Text>
      <dl
        style={{
          display: 'grid',
          gridTemplateColumns: 'auto 1fr',
          gap: 'var(--spacing-2) var(--spacing-4)',
          margin: 'var(--spacing-3) 0 0',
        }}
      >
        {ROWS.map(([label, value]) => (
          <div key={label} style={{ display: 'contents' }}>
            <dt>
              <Text type="supporting" color="secondary">
                {label}
              </Text>
            </dt>
            <dd style={{ margin: 0 }}>
              <Text type="supporting">{value}</Text>
            </dd>
          </div>
        ))}
      </dl>
    </AppModal>
  )
}
