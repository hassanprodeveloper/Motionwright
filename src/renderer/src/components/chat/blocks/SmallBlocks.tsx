import type { ReactNode } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Markdown } from '@astryxdesign/core/Markdown'
import { ChatMessage, ChatMessageBubble } from '@astryxdesign/core/Chat'
import { StatusDot } from '@astryxdesign/core/StatusDot'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { ChatBlock } from '@shared/chat-blocks'

type Of<T extends ChatBlock['type']> = Extract<ChatBlock, { type: T }>

/** A user or agent message; mentions show as "@name" chips under the text. */
export function TextBubble({ block }: { block: Of<'text'> }): ReactNode {
  const isUser = block.role === 'user'
  return (
    <ChatMessage sender={isUser ? 'user' : 'assistant'}>
      <ChatMessageBubble variant={isUser ? 'filled' : 'ghost'}>
        {isUser || !block.text ? (
          <Text as="div">{block.text || (block.streaming ? '…' : '')}</Text>
        ) : (
          <Markdown isStreaming={block.streaming}>{block.text}</Markdown>
        )}
        {(block.mentions?.length ?? 0) > 0 && (
          <Stack direction="horizontal" gap={1}>
            {block.mentions?.map((m) => (
              <Badge key={m.id} label={`@${m.name}`} variant="blue" />
            ))}
          </Stack>
        )}
      </ChatMessageBubble>
    </ChatMessage>
  )
}

const seconds = (from?: string | number, to?: string | number): number | undefined => {
  if (from === undefined || to === undefined) return undefined
  return Math.max(0, Math.round((new Date(to).getTime() - new Date(from).getTime()) / 1000))
}

export function ThinkingLine({ block }: { block: Of<'thinking'> }): ReactNode {
  const s = seconds(block.at, block.endedAt)
  return (
    <Stack gap={0.5}>
      <Text type="supporting">{s === undefined ? 'Thinking…' : `Thought for ${s}s`}</Text>
      {block.text && (
        <Text type="supporting" size="sm">
          {block.text}
        </Text>
      )}
    </Stack>
  )
}

const TOOL_DOT = { running: 'accent', done: 'success', failed: 'error' } as const

export function ToolLine({ block }: { block: Of<'tool-call'> }): ReactNode {
  return (
    <Stack direction="horizontal" gap={1.5} align="center">
      <StatusDot
        variant={TOOL_DOT[block.state]}
        label={block.state}
        isPulsing={block.state === 'running'}
      />
      <Text type="supporting">{[block.label, block.detail].filter(Boolean).join(' · ')}</Text>
    </Stack>
  )
}

/** "Worked for <n>s" when a turn ends. */
export function TurnLine({ block }: { block: Of<'turn'> }): ReactNode {
  const s = Math.max(0, Math.round((block.endedAt - block.startedAt) / 1000))
  const how = block.state === 'done' ? '' : block.state === 'stopped' ? ' (stopped)' : ' (failed)'
  return (
    <Text type="supporting" size="sm">
      {`Worked for ${s}s${how}`}
    </Text>
  )
}

export function ResearchLine({ block }: { block: Of<'research'> }): ReactNode {
  const what =
    block.kind === 'search'
      ? `Searched “${block.query}”`
      : `Read ${block.title ?? block.url ?? block.query}`
  return (
    <Stack gap={0.5}>
      <Text type="supporting">{`${what} · ${block.sources.length} sources`}</Text>
      {block.error && <Text type="supporting">{block.error}</Text>}
    </Stack>
  )
}
