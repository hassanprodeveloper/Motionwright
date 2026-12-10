import type { ConfirmInput, ConfirmResult } from '@shared/ipc/harness/contract-app-control'
import type { HarnessHandlers } from '../register'

/** `app:confirm` (spec 056): the user's click on a confirmation card. Everything lives in the confirmer. */
export const appControlHandlers = (
  confirm: (input: ConfirmInput) => Promise<ConfirmResult>,
): Pick<HarnessHandlers, 'app:confirm'> => ({ 'app:confirm': (input) => confirm(input) })
