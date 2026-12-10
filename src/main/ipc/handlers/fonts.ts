import type { BrandSessionService } from '../../brand-session/service'
import type { FontsService } from '../../fonts/service'
import type { IpcHandlers } from '../register'

type FontChannel = Extract<keyof IpcHandlers, `fonts:${string}`>

export const fontsHandlers = (
  s: FontsService,
  session: Pick<BrandSessionService, 'useFont' | 'addFontFile'>,
): Pick<IpcHandlers, FontChannel> => ({
  'fonts:list': ({ id, refresh }) => s.list(id, refresh),
  'fonts:use': ({ id, role, family }) => session.useFont(id, role, family),
  'fonts:addFile': ({ id, role }) => session.addFontFile(id, role),
})
