import { useState, type ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { StatusDot } from '@astryxdesign/core/StatusDot'
import { Text } from '@astryxdesign/core/Text'
import type { UserMessage } from '@shared/chat-blocks'
import type { Element } from '@shared/elements'
import type { SessionSummary } from '@shared/sessions'
import type { ComposerDraft } from '../../lib/chat/composer'
import { startInput } from '../../lib/sessions/home'
import { statusView } from '../../lib/sessions/status-view'
import { ChatComposer } from '../chat/ChatComposer'
import { EMPTY_DRAFT } from '../chat/ChatView'

type Props = {
  /** Already cut to the recent list (recentSessions). */
  recent: SessionSummary[]
  onStart: (input: { message?: UserMessage }) => void
  onOpen: (id: string) => void
  /** Library elements; the prompt box is a ChatComposer, so @-mentions work as in a chat. */
  elements: readonly Element[]
}

/**
 * AC-41: the new-chat landing: heading "What do you want to make?", a prompt box (Enter calls
 * `onStart(startInput(draft))`) and a "Recent" list of session titles with status, or no list when empty.
 */
export function HomeLanding({ recent, onStart, onOpen, elements }: Props): ReactNode {
  const [draft, setDraft] = useState<ComposerDraft>(EMPTY_DRAFT)
  return (
    <Stack gap={6} padding={4}>
      <Stack gap={3}>
        <Heading level={1}>What do you want to make?</Heading>
        <ChatComposer
          draft={draft}
          isRunning={false}
          onDraftChange={setDraft}
          onSend={() => {
            onStart(startInput(draft))
            setDraft(EMPTY_DRAFT)
          }}
          onStop={() => {}}
          elements={elements}
        />
        <Stack direction="horizontal">
          <Button label="Blank chat" variant="ghost" size="sm" onClick={() => onStart({})} />
        </Stack>
      </Stack>
      {recent.length > 0 && (
        <Stack gap={2}>
          <Heading level={2}>Recent</Heading>
          {recent.map((s) => {
            const st = statusView(s.status)
            return (
              <Stack key={s.id} direction="horizontal" gap={2} align="center">
                <StatusDot variant={st.variant} label={st.label} isPulsing={st.isPulsing} />
                <Button label={s.title} variant="ghost" onClick={() => onOpen(s.id)} />
                {s.unread && (
                  <Text type="supporting" size="sm">
                    Unread
                  </Text>
                )}
              </Stack>
            )
          })}
        </Stack>
      )}
    </Stack>
  )
}
