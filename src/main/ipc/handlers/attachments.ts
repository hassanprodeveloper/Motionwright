import type { AttachmentService } from '../../attachments/service'
import type { IpcHandlers } from '../register'

export const attachmentHandlers = (
  attachments: AttachmentService,
): Pick<
  IpcHandlers,
  'attachments:add' | 'attachments:pick' | 'attachments:fromLibrary' | 'attachments:discard'
> => ({
  'attachments:add': ({ id, name, data, source }) => attachments.add(id, name, data, source),
  'attachments:pick': ({ id }) => attachments.pick(id),
  'attachments:fromLibrary': ({ id, mediaIds }) => attachments.fromLibrary(id, mediaIds),
  'attachments:discard': async ({ id, attachmentId }) => {
    await attachments.discard(id, attachmentId)
  },
})
