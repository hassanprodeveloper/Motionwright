import { useState } from 'react'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Text } from '@astryxdesign/core/Text'
import { clockTime } from '../lib/turn-view'

type Props = {
  /** The text Copy puts on the clipboard. */
  text: string
  /** Epoch ms when known; no time is shown otherwise. */
  at?: number
}

/** Shown under an assistant message on hover or focus: Copy and, when real, the time. */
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
    <div className="mw-actions">
      <IconButton
        label={isCopied ? 'Copied' : 'Copy message'}
        size="sm"
        variant="ghost"
        icon={<Icon icon={isCopied ? 'check' : 'copy'} />}
        onClick={() => void copy()}
      />
      {at !== undefined && (
        <Text type="supporting" size="sm">
          {clockTime(at)}
        </Text>
      )}
    </div>
  )
}
