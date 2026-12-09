import type { BriefService } from '../../brief/service'
import type { IpcHandlers } from '../register'

export const briefHandlers = (
  briefs: BriefService,
): Pick<IpcHandlers, 'brief:build' | 'brief:save' | 'brief:validate' | 'brief:apply'> => ({
  'brief:build': async ({ id }) => ({ markdown: await briefs.build(id) }),
  'brief:save': async ({ id, markdown }) => ({ saved: await briefs.save(id, markdown) }),
  'brief:validate': ({ markdown }) => briefs.validate(markdown),
  'brief:apply': async ({ id, markdown }) => ({ notices: await briefs.apply(id, markdown) }),
})
