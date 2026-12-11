import { PackManifest } from '@shared/tools/manifest'
import type { PackDefinition } from '../../types'
import { createConfirmStore } from './confirm'
import type { ConfirmStore } from './confirm'
import { APP_SKILL } from './skill'
import { APP_TOOLS } from './specs'
import { createAppTool } from './tool'
import type { AppPorts } from './types'

export const appManifest = PackManifest.parse({
  id: 'app',
  title: 'App control',
  summary:
    'Open pages, manage chats, outputs, collections, the library, storage, settings and modules. Risky actions ask first.',
  tier: 'free',
  version: '1.0.0',
})

/** The app pack (spec 056). Not core: found with tools_find. Confirm actions run only from `app:confirm`. */
export const createAppPack = (ports: AppPorts, store: ConfirmStore): PackDefinition => ({
  manifest: appManifest,
  skill: APP_SKILL,
  tools: APP_TOOLS.map((spec) => createAppTool(spec, ports, store)),
})

const notWired = (): never => {
  throw new Error('The app tools are not connected yet.')
}

/** Static pack for the registry and the search eval; the composition root builds the real one. */
export const pack: PackDefinition = createAppPack(
  {
    invoke: notWired,
    navigate: notWired,
    chat: { read: notWired, patch: notWired },
    log: notWired,
    now: Date.now,
  },
  createConfirmStore(Date.now),
)
