import { useId, useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Dialog } from '@astryxdesign/core/Dialog'
import { Divider } from '@astryxdesign/core/Divider'
import { Heading, Text } from '@astryxdesign/core/Text'
import { HStack } from '@astryxdesign/core/HStack'
import { useMediaQuery } from '@astryxdesign/core/hooks'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Icon } from '@astryxdesign/core/Icon'
import { Layout } from '@astryxdesign/core/Layout'
import { SideNav, SideNavItem, SideNavSection } from '@astryxdesign/core/SideNav'
import { VStack } from '@astryxdesign/core/VStack'
import { DEFAULT_SETTINGS_PANEL, SETTINGS_PANELS } from '../../lib/settings-view'
import type { SettingsPanelId } from '../../lib/settings-view'
import type { Page } from '../../lib/nav-view'
import type { EngineHook } from '../../lib/sessions/use-engine'
import { SettingsPanelBody } from './SettingsPanelBody'

type Props = {
  isOpen: boolean
  /** Opens on this panel (a mic tap asks for Voice); the rail still switches freely. */
  initialPanel?: SettingsPanelId
  onClose: () => void
  engine: EngineHook
  onGo: (page: Page) => void
}

const FRAME = { height: 'min(46rem, calc(100dvh - 4rem))' }

/**
 * Settings as a dialog, after the settings-dialog template (MIT, Meta Platforms; ADR 0018): category
 * list left, panel right. The header and the list stay put; only the panel scrolls (spec 022).
 */
export function SettingsDialog({ isOpen, initialPanel, onClose, engine, onGo }: Props) {
  const [panel, setPanel] = useState<SettingsPanelId>(initialPanel ?? DEFAULT_SETTINGS_PANEL)
  const titleId = useId()
  const isNarrow = useMediaQuery('(max-width: 640px)')
  const active = SETTINGS_PANELS.find((p) => p.id === panel) ?? SETTINGS_PANELS[0]!
  const close = (
    <IconButton
      label="Close settings"
      variant="ghost"
      size="sm"
      icon={<Icon icon="close" size="sm" />}
      onClick={onClose}
    />
  )
  const body = (
    <div
      className="mw-settings-panel"
      style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto' }}
    >
      <VStack gap={4} padding={4}>
        <VStack gap={0.5}>
          <Heading level={2}>{active.label}</Heading>
          <Text type="supporting" color="secondary">
            {active.description}
          </Text>
        </VStack>
        <SettingsPanelBody panel={panel} engine={engine} onGo={onGo} />
      </VStack>
    </div>
  )
  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={(open) => !open && onClose()}
      purpose="form"
      width="min(70rem, 94vw)"
      maxHeight="calc(100dvh - 4rem)"
      padding={0}
      aria-labelledby={titleId}
    >
      <div
        data-testid="settings-dialog"
        style={{ ...FRAME, display: 'flex', flexDirection: 'column', minHeight: 0 }}
      >
        {isNarrow ? (
          <>
            <HStack gap={2} align="center" paddingInline={3} paddingBlock={2}>
              <Heading level={4} id={titleId} style={{ flex: 1 }}>
                Settings
              </Heading>
              {close}
            </HStack>
            <HStack
              as="nav"
              className="mw-settings-tabs"
              aria-label="Settings sections"
              gap={1}
              wrap="nowrap"
              isScrollable
              paddingInline={3}
              paddingBlock={2}
            >
              {SETTINGS_PANELS.map((p) => (
                <Button
                  key={p.id}
                  label={p.label}
                  size="sm"
                  variant={p.id === panel ? 'secondary' : 'ghost'}
                  onClick={() => setPanel(p.id)}
                />
              ))}
            </HStack>
            <Divider />
            {body}
          </>
        ) : (
          <Layout
            start={
              <SideNav
                aria-label="Settings sections"
                header={
                  <HStack gap={2} align="center" paddingInline={2} minHeight={32}>
                    <Heading level={4} accessibilityLevel={1} id={titleId}>
                      Settings
                    </Heading>
                  </HStack>
                }
              >
                <SideNavSection title="Settings" isHeaderHidden>
                  {SETTINGS_PANELS.map((p) => (
                    <SideNavItem
                      key={p.id}
                      label={p.label}
                      isSelected={p.id === panel}
                      onClick={() => setPanel(p.id)}
                    />
                  ))}
                </SideNavSection>
              </SideNav>
            }
            content={
              <div
                style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}
              >
                <HStack justify="end" paddingInline={3} paddingBlockStart={3}>
                  {close}
                </HStack>
                {body}
              </div>
            }
          />
        )}
      </div>
    </Dialog>
  )
}
