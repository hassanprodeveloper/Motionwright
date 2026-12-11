import { useContext, useState, type ReactNode } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ChatBlock } from '@shared/chat-blocks'
import { ChatSessionContext } from '../../../lib/chat/session-context'
import { invoke } from '../../../lib/ipc'
import { fontOptionLine, usedLabel } from '../../../lib/chat/font-options-view'

type Props = { block: Extract<ChatBlock, { type: 'font-options' }> }
type Role = 'heading' | 'body' | 'both'

const ROLES: readonly { role: Role; label: string }[] = [
  { role: 'heading', label: 'Heading' },
  { role: 'body', label: 'Body' },
  { role: 'both', label: 'Both' },
]

/**
 * Font candidates with Use buttons (spec 057). A button sends the candidate id and a role to `fonts:use`; main runs
 * the usable gate (a catalogue font is downloaded only now) and says why a font is refused.
 */
export function FontOptionsBlock({ block }: Props): ReactNode {
  const sessionId = useContext(ChatSessionContext)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | undefined>()
  const use = (candidateId: string, role: Role): void => {
    if (!sessionId) return
    setBusy(true)
    void invoke('fonts:use', { sessionId, role, candidateId })
      .then((r) => setMessage(r.message))
      .catch((e: unknown) => setMessage(e instanceof Error ? e.message : String(e)))
      .finally(() => setBusy(false))
  }
  return (
    <Card>
      <Stack gap={3}>
        <Text weight="semibold">Fonts</Text>
        {block.fonts.map((f) => {
          const used = usedLabel(block.used, f.id)
          return (
            <Stack key={f.id} direction="horizontal" gap={2} align="center" justify="between">
              <Stack gap={0.5}>
                <Text weight="semibold">{f.family}</Text>
                <Text type="supporting">{fontOptionLine(f)}</Text>
              </Stack>
              <Stack direction="horizontal" gap={1} align="center">
                {used && <Badge label={used} variant="success" />}
                {ROLES.map((r) => (
                  <Button
                    key={r.role}
                    label={r.label}
                    size="sm"
                    isDisabled={busy || !sessionId}
                    onClick={() => use(f.id, r.role)}
                  />
                ))}
              </Stack>
            </Stack>
          )
        })}
        {message && <Text type="supporting">{message}</Text>}
      </Stack>
    </Card>
  )
}
