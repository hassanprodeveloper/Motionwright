import type { OutputDetail } from '@shared/assets/gallery'
import type { ChatBlock } from '@shared/chat-blocks'
import { previewOf } from '../gallery/preview-view'

type OutputBlock = Extract<ChatBlock, { type: 'output' }>

export type ArtifactView = {
  title: string
  kind: OutputBlock['kind']
  versionId: string
  /** An image address when the version is an image (or a pdf with a page image); else the card shows the kind. */
  thumbnailUrl?: string
}

/** AC-3: what the artifact card shows for one output block: thumbnail or kind, title, version. */
export function artifactView(
  block: OutputBlock,
  detail: OutputDetail | null | undefined,
): ArtifactView {
  const model = previewOf(detail, block.versionId)
  const view: ArtifactView = { title: block.title, kind: block.kind, versionId: block.versionId }
  if (model.type === 'image') view.thumbnailUrl = model.url
  return view
}
