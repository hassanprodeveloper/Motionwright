import { useState } from 'react'
import { ChatMessageMetadata } from '@astryxdesign/core/Chat'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Timestamp } from '@astryxdesign/core/Timestamp'

type Props = {
  /** The text Copy puts on the clipboard. */
  text: string
  /** Epoch ms when known; no time is shown otherwise. */
  at?: number
}

/** The template's message metadata under an assistant answer: the time when real, and Copy in its footer. */
export function MessageActions({ text, at }: Props) {
  const [isCopied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      setCopied(false)
    }
  }
  return (
    <ChatMessageMetadata
      timestamp={
        at !== undefined ? (
          <Timestamp value={new Date(at).toISOString()} format="time" />
        ) : undefined
      }
      footer={
        <IconButton
          label={isCopied ? 'Copied' : 'Copy message'}
          size="sm"
          variant="ghost"
          icon={<Icon icon={isCopied ? 'check' : 'copy'} />}
          onClick={() => void copy()}
        />
      }
    />
  )
}
