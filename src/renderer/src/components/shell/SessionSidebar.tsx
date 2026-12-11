import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { NavIcon } from '@astryxdesign/core/NavIcon'
import { SideNav, SideNavHeading, SideNavItem, SideNavSection } from '@astryxdesign/core/SideNav'
import { StatusDot } from '@astryxdesign/core/StatusDot'
import { Text } from '@astryxdesign/core/Text'
import type { SidebarRow } from '../../lib/sessions/sidebar'
import { LogoSymbol } from '../BrandMark'
import { PencilGlyph, PlusGlyph, TrashGlyph } from './glyphs'

type Props = {
  rows: SidebarRow[]
  onNew: () => void
  onOpen: (id: string) => void
  onRename: (id: string) => void
  onDelete: (id: string) => void
  /** Page links (Gallery, Library, Brand kits, Storage, Activity, Setup, Settings), from HarnessShell. */
  nav?: ReactNode
}

function Row({ row, ...on }: { row: SidebarRow } & Omit<Props, 'rows' | 'nav' | 'onNew'>) {
  return (
    <div data-session-id={row.id}>
      <SideNavItem
        label={row.title}
        isSelected={row.isActive}
        icon={
          <StatusDot
            variant={row.status.variant}
            label={row.status.label}
            isPulsing={row.status.isPulsing}
            tooltip={row.status.label}
          />
        }
        endContent={row.unread ? <StatusDot variant="accent" label="Unread" /> : undefined}
        onClick={() => on.onOpen(row.id)}
        actions={
          <>
            <IconButton
              label="Rename"
              size="sm"
              variant="ghost"
              icon={<Icon icon={PencilGlyph} />}
              onClick={() => on.onRename(row.id)}
            />
            <IconButton
              label="Delete"
              size="sm"
              variant="ghost"
              icon={<Icon icon={TrashGlyph} />}
              onClick={() => on.onDelete(row.id)}
            />
          </>
        }
      />
    </div>
  )
}

/**
 * AC-33: SideNav with "New chat" on top, then every session row (title, StatusDot + label, an
 * unread dot labelled "Unread", a row menu with Rename and Delete), then `nav`. Rows carry
 * `data-session-id`; the active row is selected.
 */
export function SessionSidebar({ rows, nav, onNew, ...on }: Props): ReactNode {
  return (
    <SideNav
      collapsible
      resizable={{ defaultWidth: 260, minWidth: 200, maxWidth: 380, autoSaveId: 'mw-side-nav' }}
      header={
        <SideNavHeading heading="Motionwright" icon={<NavIcon icon={<LogoSymbol size={20} />} />} />
      }
      topContent={
        <Button
          label="New chat"
          variant="primary"
          icon={<Icon icon={PlusGlyph} />}
          onClick={onNew}
        />
      }
      footer={nav}
    >
      <SideNavSection title="Chats">
        {rows.length === 0 ? (
          <Text type="supporting" size="sm">
            No chats yet
          </Text>
        ) : (
          rows.map((row) => <Row key={row.id} row={row} {...on} />)
        )}
      </SideNavSection>
    </SideNav>
  )
}
