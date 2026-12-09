import type { ReactNode } from 'react'
import { Divider } from '@astryxdesign/core/Divider'
import { NavIcon } from '@astryxdesign/core/NavIcon'
import { SideNav, SideNavHeading, SideNavItem, SideNavSection } from '@astryxdesign/core/SideNav'
import { StatusDot } from '@astryxdesign/core/StatusDot'
import type { ModuleView } from '@shared/modules'
import { NAV_FOOTER, NAV_GROUPS, NEW_LABEL, moduleHealthNote } from '../lib/nav-view'
import type { NavItem, Page } from '../lib/nav-view'
import { LogoSymbol } from './BrandMark'
import { NAV_ICONS, NEW_ICON } from './NavIcons'

type Props = {
  page: Page
  modules: ModuleView[]
  onGo: (page: Page) => void
  /** Opens the New with Agent dialog (an action, not a page). */
  onNew: () => void
}

/** Collapsible, resizable rail after the shell-side-nav template (MIT, Astryx page templates). */
export function AppSideNav({ page, modules, onGo, onNew }: Props): ReactNode {
  const note = moduleHealthNote(modules)
  const item = (i: NavItem) => (
    <SideNavItem
      key={i.id}
      label={i.label}
      icon={NAV_ICONS[i.id]}
      isSelected={page === i.id}
      onClick={() => onGo(i.id)}
    />
  )
  return (
    <SideNav
      collapsible
      resizable={{ defaultWidth: 240, minWidth: 200, maxWidth: 360, autoSaveId: 'mw-side-nav' }}
      header={
        <SideNavHeading heading="Motionwright" icon={<NavIcon icon={<LogoSymbol size={20} />} />} />
      }
      footer={
        <>
          <SideNavSection title="App" isHeaderHidden>
            {NAV_FOOTER.map(item)}
          </SideNavSection>
          <SideNavItem
            label={note.label}
            size="sm"
            icon={<StatusDot variant={note.status} label={note.label} />}
            onClick={() => onGo('setup')}
          />
        </>
      }
    >
      {NAV_GROUPS.map((g, n) => (
        <div key={g.title}>
          {n > 0 && <Divider />}
          <SideNavSection title={g.title}>
            {n === 0 && <SideNavItem label={NEW_LABEL} icon={NEW_ICON} onClick={onNew} />}
            {g.items.map(item)}
          </SideNavSection>
        </div>
      ))}
    </SideNav>
  )
}
