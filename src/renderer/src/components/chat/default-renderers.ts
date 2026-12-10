import { notImplemented } from '../../lib/sessions/not-implemented'
import type { BlockRenderers } from './ChatBlockView'

/**
 * AC-40: what ChatBlockView uses when no renderer is passed: `renderJob` → W3's
 * `<JobChip jobId={block.jobId} label={block.label} />` (components/jobs/JobChip), `renderOutput` →
 * W7's `<OutputPreview detail={detail} versionId={block.versionId} size="block" />`
 * (components/gallery/OutputPreview).
 */
export const defaultRenderers: Required<BlockRenderers> = {
  renderJob: (block) => notImplemented(`defaultRenderers.renderJob(${block.jobId})`),
  renderOutput: (block) => notImplemented(`defaultRenderers.renderOutput(${block.outputId})`),
}
