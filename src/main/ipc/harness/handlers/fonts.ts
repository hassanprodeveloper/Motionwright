import type { FontUsed } from '@shared/ipc/harness/contract-fonts'
import type { FontsService } from '../../../fonts/service'
import type { Role } from '../../../tools/packs/brand-kit/choices'
import type { HarnessHandlers } from '../register'

export type FontsHandlers = Pick<HarnessHandlers, 'fonts:list' | 'fonts:use' | 'fonts:addFile'>

export type FontsHandlerDeps = {
  service: Pick<FontsService, 'list'>
  use: (
    sessionId: string,
    role: Role,
    pick: { candidateId?: string | undefined; family?: string | undefined },
  ) => Promise<FontUsed>
  addFile: (sessionId: string, role: Role) => Promise<FontUsed | null>
}

/** The font picker channels (spec 057); the choices themselves are `composeBrandChoices`. */
export function fontsHandlers({ service, use, addFile }: FontsHandlerDeps): FontsHandlers {
  return {
    'fonts:list': ({ refresh }) => service.list(refresh),
    'fonts:use': ({ sessionId, role, candidateId, family }) => {
      if (!candidateId && !family)
        return { ok: false, saved: false, message: 'Choose a font first.' }
      return use(sessionId, role, { candidateId, family })
    },
    'fonts:addFile': ({ sessionId, role }) => addFile(sessionId, role),
  }
}
