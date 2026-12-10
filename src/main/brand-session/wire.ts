import { join } from 'node:path'
import { readFile } from 'node:fs/promises'
import { app, dialog, BrowserWindow, nativeImage } from 'electron'
import { LOGO_EXTENSIONS } from '@shared/brand'
import type { BrandAssetRole } from '@shared/brand'
import type { Agent } from '../agent/port'
import { createBrandAssets } from '../brand/assets'
import type { BrandService } from '../brand/service'
import type { BrandStore } from '../brand/store'
import { sendEvent } from '../claude/wire'
import type { ClaudeService } from '../claude/service'
import type { AttachmentService } from '../attachments/service'
import type { ChatService } from '../chat/types'
import { scopedChat } from '../chat/scoped'
import { listStyles } from '../knowledge'
import { createGuardedGet } from '../research/guarded-get'
import type { SettingsStore } from '../settings/store'
import { createLogoFromAttachments } from './attach-logo'
import { createBrandChat } from './chat'
import { brandSessionsRoot } from './paths'
import { brandSessionContext } from './context'
import { createBrandSessionService } from './service'
import { createSiteReader } from './site-read'
import { createRealFontActions, createRealFontGate } from './wire-fonts'
import { createBrandSessionStore } from './store'
import { createBrandTools } from './tools'

const pickLogo = async (): Promise<string | undefined> => {
  const options = {
    properties: ['openFile' as const],
    title: 'Choose a logo',
    filters: [{ name: 'Logo', extensions: [...LOGO_EXTENSIONS] }],
  }
  const win = BrowserWindow.getFocusedWindow()
  const r = win ? await dialog.showOpenDialog(win, options) : await dialog.showOpenDialog(options)
  return r.canceled ? undefined : r.filePaths[0]
}

type Deps = {
  agent: Agent
  claude: ClaudeService
  settings: SettingsStore
  brand: BrandService
  brandStore: BrandStore
  generationChat: ChatService
  attachments: AttachmentService
}

/** Real-process wiring of brand kit sessions: store, chat (same Agent port), tools, service (spec 012). */
export function createRealBrandSession(d: Deps) {
  const data = join(app.getPath('userData'), 'data')
  const store = createBrandSessionStore({
    root: brandSessionsRoot(),
    trashRoot: join(data, 'trash'),
  })
  const get = createGuardedGet({ userAgent: `Motionwright/${app.getVersion()}` })
  const styles = listStyles().map((s) => s.id)
  const { gate, files, list: fonts } = createRealFontGate(store)
  const researchOn = async (): Promise<boolean> => (await d.settings.load()).research.enabled

  const userTexts = async (id: string): Promise<string[]> =>
    (await store.readChat(id)).flatMap((b) => {
      if (b.type === 'text' && b.role === 'user') return [b.text]
      if (b.type === 'form' && b.values)
        return Object.values(b.values).filter((v): v is string => typeof v === 'string')
      return []
    })

  const context = async (id: string): Promise<string> => {
    const session = await store.get(id)
    const draft = await store.readDraft(id)
    return brandSessionContext({
      draft,
      swatches: await store.readSwatches(id),
      site: await store.readSite(id),
      kit: session?.kitId ? ((await d.brand.get(session.kitId)) ?? null) : null,
      hasLogo: Boolean(draft.logo),
      concepts: (await store.candidates(id)).flatMap((c) => (c.label ? [c.label] : [])),
      fonts: (await store.candidates(id)).flatMap((c) =>
        c.font ? [{ id: c.id, family: c.font.family, category: c.font.category }] : [],
      ),
      researchOn: await researchOn(),
      decisions: await store.readDecisions(id),
      knownStyles: styles,
    })
  }

  const chat = createBrandChat({
    store,
    agent: d.agent,
    isReady: async () => (await d.claude.getStatus()).state === 'ready',
    emit: (event) => sendEvent('chat:event', event),
    context,
    attachments: d.attachments,
    onImages: createLogoFromAttachments({
      store,
      read: (id, ref) => readFile(d.attachments.pathOf(id, ref)),
      toPng: (data) => nativeImage.createFromBuffer(data).toPNG(),
    }),
    tools: (id, io) =>
      createBrandTools({
        id,
        store,
        ...io,
        isResearchOn: researchOn,
        fonts: gate,
        userTexts: () => userTexts(id),
        knownStyles: styles,
        reader: createSiteReader({ get, addCandidate: (c) => store.addCandidate(id, c) }),
      }),
  })

  let chosen: string | undefined
  const assets = createBrandAssets({ store: d.brandStore, pickFile: async () => chosen })
  const importFile = async (kitId: string, role: BrandAssetRole, path: string) => {
    chosen = path
    try {
      return await assets.importAsset(kitId, role)
    } finally {
      chosen = undefined
    }
  }
  const fontActions = createRealFontActions({
    store,
    brandStore: d.brandStore,
    gate,
    files,
    assets,
    importFile,
  })
  const service = createBrandSessionService({
    store,
    brand: d.brand,
    pickLogo,
    importLogo: (kitId, path) => importFile(kitId, 'logo', path),
    fonts: fontActions,
  })
  return {
    service,
    fonts,
    chat: scopedChat(d.generationChat, chat, async (id) => (await store.get(id)) !== undefined),
  }
}
