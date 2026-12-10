import { useState, type ReactNode } from 'react'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { StatusDot } from '@astryxdesign/core/StatusDot'
import { Tab, TabList } from '@astryxdesign/core/TabList'
import type { TabItem } from '../../lib/sessions/tab-strip'
import { PlusGlyph } from './glyphs'

type Props = {
  items: TabItem[]
  onActivate: (id: string) => void
  onClose: (id: string) => void
  /** Called with the full new order after a drag. */
  onReorder: (open: string[]) => void
  onNew: () => void
}

/** The order after dropping `from` onto `to`'s place. */
const moved = (ids: string[], from: string, to: string): string[] => {
  const rest = ids.filter((id) => id !== from)
  const at = rest.indexOf(to)
  return at < 0 ? ids : [...rest.slice(0, at), from, ...rest.slice(at)]
}

/**
 * AC-36: a tab per open session (title, StatusDot, unread dot, close button labelled "Close <title>"),
 * the active one `aria-selected`, and a "New chat" button at the end.
 */
export function SessionTabs({ items, onActivate, onClose, onReorder, onNew }: Props): ReactNode {
  const [dragged, setDragged] = useState<string | null>(null)
  const active = items.find((i) => i.isActive)?.id ?? ''
  const ids = items.map((i) => i.id)
  return (
    <TabList value={active} role="tablist" onChange={onActivate} hasDivider overflow="auto">
      {items.map((item) => (
        <span
          key={item.id}
          draggable
          onDragStart={() => setDragged(item.id)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={() => {
            if (dragged && dragged !== item.id) onReorder(moved(ids, dragged, item.id))
            setDragged(null)
          }}
          style={{ display: 'inline-flex', alignItems: 'center' }}
        >
          <Tab
            value={item.id}
            label={item.title}
            endContent={
              <StatusDot
                variant={item.unread ? 'accent' : item.status.variant}
                label={item.unread ? `${item.status.label}, unread` : item.status.label}
                isPulsing={item.status.isPulsing}
              />
            }
          />
          <IconButton
            label={`Close ${item.title}`}
            size="sm"
            variant="ghost"
            icon={<Icon icon="close" />}
            onClick={() => onClose(item.id)}
          />
        </span>
      ))}
      <IconButton
        label="New chat"
        size="sm"
        variant="ghost"
        icon={<Icon icon={PlusGlyph} />}
        onClick={onNew}
      />
    </TabList>
  )
}
