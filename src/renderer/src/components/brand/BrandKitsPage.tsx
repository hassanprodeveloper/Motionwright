import { useState, type ReactElement } from 'react'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { MAKE_KIT_PROMPT } from '../../lib/brand/brand-page-view'
import { useBrandKits } from '../../lib/brand/use-brand-kits'
import { screenState } from '../../lib/screen-state'
import { PageHeader } from '../PageHeader'
import { DataState } from '../states/DataState'
import { BrandKitDetail } from './BrandKitDetail'
import { BrandKitGrid } from './BrandKitGrid'
import { DeleteKitModal } from './DeleteKitModal'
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
 * (`brand:get`), and every card (drafts too) has Delete, which moves it to the trash (`brand:delete`) after asking.
 */
export function BrandKitsPage({ onOpenChat, onStartChat }: Props): ReactElement {
  const b = useBrandKits()
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const state = screenState({ isLoaded: b.isLoaded, error: b.error, count: 1 }) // the grid shows its own empty state
  const editInChat = (id: string, name: string): void => onStartChat(editInChatPrompt({ id, name }))
  const ask = (id: string): void => setConfirmId(id)
  const target = confirmId === null ? null : (b.kits.find((k) => k.id === confirmId) ?? null)
  const modal = (
    <DeleteKitModal
      kit={
        confirmId === null
          ? null
          : { id: confirmId, name: target?.name ?? b.open?.kit.name ?? 'this kit' }
      }
      onCancel={() => setConfirmId(null)}
      onConfirm={(id) => {
        setConfirmId(null)
        void b.remove(id)
      }}
    />
  )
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
          onDelete={ask}
          fontFields={
            <KitFontFields
              kitId={kit.id}
              fonts={{ heading: kit.fonts.heading.family, body: kit.fonts.body.family }}
              onChanged={() => void b.show(kit.id)}
            />
          }
        />
        {modal}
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
          onDelete={ask}
          onEditInChat={(id) => editInChat(id, b.kits.find((k) => k.id === id)?.name ?? 'this kit')}
          onOpenChat={onOpenChat}
          onMake={() => onStartChat(MAKE_KIT_PROMPT)}
        />
      </DataState>
      {modal}
    </Stack>
  )
}
