import type { Requirement, ToolManifest } from '@shared/tools/manifest'

const RENDER: Requirement[] = [
  { kind: 'module', id: 'hyperframes' },
  { kind: 'module', id: 'browser' },
  { kind: 'module', id: 'ffmpeg' },
  { kind: 'module', id: 'ffprobe' },
]

export const videoBatch: ToolManifest = {
  pack: 'video',
  version: '1.0.0',
  core: false,
  risk: 'local',
  name: 'video_batch',
  label: 'Queueing the batch render',
  summary:
    'Render one video template once per row of a data table (ad variants, per-person videos, recaps) into one output with one version per row.',
  description:
    'Queues a batch on the render lane and returns { jobId, position } at once; end your turn. `name` is a video work folder written with video_write whose index.html loads the row with <script src="row.js"></script> (placed before your own script) and reads `const row = window.__ROW` (row.headline, ...). Give the rows as `rows` (array of objects) or `csv` (first line = column names); at most 50 rows, column names must be simple identifiers, values are plain data. Each row is rendered into its own copy of the folder; every video is one version of ONE output (labelColumn names the versions). stage draft (default) or final. A row that fails is reported by label while the others still render; a retry skips rows already rendered.',
  keywords: [
    'batch',
    'variants',
    'bulk',
    'spreadsheet',
    'csv',
    'template',
    'personalized',
    'ad variations',
    'wrapped',
    'per row',
    'video',
  ],
  examples: [
    'make 10 versions of this ad, one per product in my csv',
    'render the text message video for each row of this table',
    'make a wrapped recap video for each of these customers',
  ],
  requires: RENDER,
  async: true,
}
