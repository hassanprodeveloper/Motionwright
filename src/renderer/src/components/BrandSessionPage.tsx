import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { useMediaQuery } from '@astryxdesign/core/hooks'
import { Layout, LayoutContent, LayoutHeader } from '@astryxdesign/core/Layout'
import { Stack, StackItem } from '@astryxdesign/core/Stack'
import { FONT_RIGHTS_NOTICE } from '../lib/font-files'
import { fontsAddedMessage } from '../lib/font-message'
import { useAttachments } from '../lib/use-attachments'
import { useBrandSession } from '../lib/use-brand-session'
import { useChat } from '../lib/use-chat'
import { useFontChoices } from '../lib/use-font-choices'
import { useSettings } from '../lib/use-research'
import { BrandDraftColumn, BrandDraftDrawer } from './BrandDraftColumn'
import { ChatBody } from './ChatBody'
import { KitDraftPanel } from './KitDraftPanel'
import { PageHeader } from './PageHeader'
import { ResearchSwitch } from './ResearchSwitch'

type Props = { id: string; onClose: () => void }

const WIDE = '(min-width: 1180px)'
const EMPTY = {
  title: 'Describe the brand',
  description:
    'Tell Claude about the brand, paste a website address or drop in a logo. Or ask it to design a logo for you.',
}
const nothing = (): void => undefined

/**
 * A brand kit session on the same chat page as a generation (spec 048): transcript, composer, questions card,
 * queue and attachments, with the draft kit in a side panel. Opened only from the Brands page (spec 012).
 */
export function BrandSessionPage({ id, onClose }: Props) {
  const chat = useChat(id)
  const attach = useAttachments(id)
  const session = useBrandSession(id, onClose)
  const research = useSettings()
  const fontChoices = useFontChoices(id, session.view?.candidates)
  const [draft, setDraft] = useState('')
  const [isDrawerOpen, setDrawerOpen] = useState(false)
  const isWide = useMediaQuery(WIDE)
  const panel = session.view && (
    <KitDraftPanel
      view={session.view}
      error={session.error}
      onEdit={(patch) => void session.edit(patch)}
      onPick={(cid) => void session.pick(cid)}
      onUpload={() => void session.uploadLogo()}
      fonts={{
        choices: fontChoices.choices,
        isRefreshing: fontChoices.isRefreshing,
        issues: session.fontIssues,
        onPick: (role, family) => void session.useFont(role, family),
        onAddFile: (role) => void session.addFontFile(role),
        onRefresh: () => void fontChoices.refresh(),
      }}
    />
  )
  /** Fonts go to the draft; then Claude is told, so it can ask heading, body or both (spec 048). */
  const addFonts = async (files: File[]): Promise<void> => {
    const added: string[] = []
    for (const file of files) {
      const out = await session.addFont(file)
      if ('error' in out) attach.report(out.error)
      else added.push(out.family)
    }
    if (added.length) void chat.submit(fontsAddedMessage(added))
  }
  const enabled = research.settings?.research.enabled ?? true
  return (
    <>
      <Layout
        height="fill"
        header={
          <LayoutHeader hasDivider>
            <PageHeader
              title={session.view?.draft.name?.trim() || 'Make a brand kit with AI'}
              subtitle={session.view?.draft.name?.trim() ? 'Brand kit with AI' : undefined}
              actions={
                <>
                  <ResearchSwitch
                    app={enabled}
                    generation={enabled}
                    onChange={research.setResearch}
                  />
                  {!isWide && <Button label="Draft kit" onClick={() => setDrawerOpen(true)} />}
                  <Button
                    label="Back to brand kits"
                    variant="ghost"
                    onClick={() => void session.leave()}
                  />
                </>
              }
            />
          </LayoutHeader>
        }
        content={
          <LayoutContent role="main" padding={0} isScrollable={false}>
            <Stack direction="horizontal" height="100%">
              <StackItem size="fill" style={{ minWidth: 0 }}>
                <ChatBody
                  id={id}
                  chat={chat}
                  attach={attach}
                  draft={draft}
                  onDraftChange={setDraft}
                  contextParts={[FONT_RIGHTS_NOTICE]}
                  onFontFiles={(files) => void addFonts(files)}
                  onTurnOffResearch={() => void research.setResearch(false)}
                  onNavigate={nothing}
                  empty={EMPTY}
                  isBrandSession
                  logo={{
                    chosen: session.view?.draft.logo,
                    onPick: (cid) => void session.pick(cid),
                  }}
                />
              </StackItem>
              {isWide && panel && <BrandDraftColumn>{panel}</BrandDraftColumn>}
            </Stack>
          </LayoutContent>
        }
      />
      <BrandDraftDrawer isOpen={isDrawerOpen && !isWide} onOpenChange={setDrawerOpen}>
        {panel}
      </BrandDraftDrawer>
    </>
  )
}
