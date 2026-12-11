import type { elementsContract } from '@shared/ipc/harness/contract-elements'
import type { AttachmentService } from '../../../assets/attachments/service'
import type { ElementService } from '../../../elements/service'
import type { HarnessHandlers } from '../register'

type ElementsChannel = keyof typeof elementsContract

/** `elements:*` and `attachments:*` (spec 053). Thin: every rule lives in the services. */
export const elementsHandlers = (
  elements: ElementService,
  attachments: AttachmentService,
): Pick<HarnessHandlers, ElementsChannel> => ({
  'elements:list': ({ kind }) => elements.list(kind),
  'elements:search': (input) => elements.search(input),
  'elements:import': ({ kind }) => elements.import(kind),
  'elements:add': ({ kind, name, data }) => elements.add(kind, name, data),
  'elements:rename': ({ id, name }) => elements.rename(id, name),
  'elements:setTags': ({ id, tags }) => elements.setTags(id, tags),
  'elements:usage': ({ id }) => elements.usage(id),
  'elements:delete': ({ id }) => elements.delete(id),
  'elements:pinOutput': ({ kind, versionId, name, ...ref }) =>
    elements.pinOutput(ref, kind, versionId, name),

  'attachments:add': ({ sessionId, name, data, source }) =>
    attachments.add(sessionId, name, data, source),
  'attachments:pick': ({ sessionId }) => attachments.pick(sessionId),
  'attachments:fromElements': ({ sessionId, elementIds }) =>
    attachments.fromElements(sessionId, elementIds),
  'attachments:discard': async ({ sessionId, attachmentId }) => {
    await attachments.discard(sessionId, attachmentId)
  },
  'attachments:promote': ({ sessionId, attachmentId, name }) =>
    attachments.promote(sessionId, attachmentId, name),
})
