import { useState, type ReactElement } from 'react'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { MAKE_KIT_PROMPT } from '../../lib/brand/brand-page-view'
import { useBrandKits } from '../../lib/brand/use-brand-kits'
import { screenState } from '../../lib/screen-state'
import { AppModal } from '../AppModal'
import { PageHeader } from '../PageHeader'
import { DataState } from '../states/DataState'
import { BrandKitDetail } from './BrandKitDetail'
import { BrandKitGrid } from './BrandKitGrid'
import { KitFontFields } from './KitFontFields'
import { editInChatPrompt } from './brand-kit-view'

type Props = {
  /** Opens a chat tab (a draft's session). */
  onOpenChat: (sessionId: string) => void
  /** Starts a new chat with this first message. */
  onStartChat: (text: string) => void
}

/**
 * Brand kits page: the card grid of kits and drafts (`brand:list`); a kit opens its detail
 * (`brand:get`), where Delete moves it to the trash (`brand:delete`) after asking.
 */
export function BrandKitsPage({ onOpenChat, onStartChat }: Props): ReactElement {
  const b = useBrandKits()
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const state = screenState({ isLoaded: b.isLoaded, error: b.error, count: 1 }) // the grid shows its own empty state
  const editInChat = (id: string, name: string): void => onStartChat(editInChatPrompt({ id, name }))
  const failure = b.failure && <Banner status="error" title={b.failure} />
  if (b.open) {
    const { kit, logoUrl } = b.open
    return (
      <Stack gap={4}>
        <Stack direction="horizontal">
          <Button label="Back to brand kits" variant="ghost" onClick={b.close} />
        </Stack>
        {failure}
        <BrandKitDetail
          kit={kit}
          logoUrl={logoUrl}
          onEditInChat={() => editInChat(kit.id, kit.name)}
          onDelete={setConfirmId}
          fontFields={
            <KitFontFields
              kitId={kit.id}
              fonts={{ heading: kit.fonts.heading.family, body: kit.fonts.body.family }}
              onChanged={() => void b.show(kit.id)}
            />
          }
        />
        <AppModal
          isOpen={confirmId !== null}
          onClose={() => setConfirmId(null)}
          title={`Delete “${kit.name}”?`}
          footer={
            <>
              <Button
                label="Delete"
                variant="destructive"
                onClick={() => {
                  if (confirmId) void b.remove(confirmId)
                  setConfirmId(null)
                }}
              />
              <Button label="Cancel" variant="ghost" onClick={() => setConfirmId(null)} />
            </>
          }
        >
          <Text>The kit moves to the trash. You can restore it from there.</Text>
        </AppModal>
      </Stack>
    )
  }
  return (
    <Stack gap={4}>
      <PageHeader
        title="Brand kits"
        subtitle="Colours, fonts and logo the agent uses to keep your videos on brand."
        actions={<Button label="New brand kit" onClick={() => onStartChat(MAKE_KIT_PROMPT)} />}
      />
      {failure}
      <DataState state={state} error={b.error} onRetry={() => void b.retry()} empty={{ title: '' }}>
        <BrandKitGrid
          kits={b.kits}
          onOpen={(id) => void b.show(id)}
          onEditInChat={(id) => editInChat(id, b.kits.find((k) => k.id === id)?.name ?? 'this kit')}
          onOpenChat={onOpenChat}
          onMake={() => onStartChat(MAKE_KIT_PROMPT)}
        />
      </DataState>
    </Stack>
  )
}
