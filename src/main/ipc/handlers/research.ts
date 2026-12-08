import type { GenerationStore } from '../../generations/store'
import type { SettingsStore } from '../../settings/store'
import type { IpcHandlers } from '../register'

type Deps = {
  settings: SettingsStore
  generations: GenerationStore
  /** Opens a source in the default browser; refuses addresses that are not saved for the generation. */
  openSource: (id: string, url: string) => Promise<void>
}

export const researchHandlers = ({
  settings,
  generations,
  openSource,
}: Deps): Pick<
  IpcHandlers,
  | 'settings:setResearch'
  | 'generations:setResearch'
  | 'generations:research'
  | 'research:openSource'
> => ({
  'settings:setResearch': ({ enabled }) =>
    settings.update((s) => ({ ...s, research: { enabled } })),
  'generations:setResearch': async ({ id, enabled }) => {
    if (enabled && !(await settings.load()).research.enabled)
      throw new Error('Web research is turned off in Settings.')
    await generations.writeSettings(id, {
      ...(await generations.readSettings(id)),
      research: enabled,
    })
  },
  'generations:research': async ({ id }) => ({
    enabled: (await generations.readSettings(id)).research,
  }),
  'research:openSource': ({ id, url }) => openSource(id, url),
})
