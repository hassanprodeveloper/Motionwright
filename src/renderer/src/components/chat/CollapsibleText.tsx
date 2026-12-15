import { useState } from 'react'
import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Text } from '@astryxdesign/core/Text'

const MAX_LINES = 8
const MAX_CHARS = 600

/** True when a message is long enough to fold behind "Show more". */
export const isLongText = (text: string): boolean =>
  text.length > MAX_CHARS || text.split('\n').length > MAX_LINES

/** User text that folds to a few lines with a Show more / Show less toggle when it is long. */
export function CollapsibleText({ text }: { text: string }): ReactNode {
  const long = isLongText(text)
  const [open, setOpen] = useState(false)
  const folded = long && !open
  return (
    <>
      <div
        data-collapsed={folded || undefined}
        style={{
          whiteSpace: 'pre-wrap',
          overflowWrap: 'anywhere',
          ...(folded
            ? {
                display: '-webkit-box',
                WebkitBoxOrient: 'vertical',
                WebkitLineClamp: MAX_LINES,
                overflow: 'hidden',
              }
            : {}),
        }}
      >
        <Text>{text}</Text>
      </div>
      {long && (
        <Button
          label={open ? 'Show less' : 'Show more'}
          variant="ghost"
          size="sm"
          onClick={() => setOpen(!open)}
        />
      )}
    </>
  )
}
