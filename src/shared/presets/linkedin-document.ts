import { EVEN_SAFE, SOURCES, documented, safeAreaLimit } from './common'
import { DestinationPreset } from './schema'

export const linkedinDocument = DestinationPreset.parse({
  id: 'linkedin-document',
  label: 'LinkedIn document (PDF)',
  kind: 'pdf',
  canvas: { width: 1080, height: 1350 },
  ratio: '4:5',
  formats: { deliverable: 'PDF' },
  count: { min: 1, max: 300, appMax: 20 },
  maxBytes: 100_000_000,
  safeArea: EVEN_SAFE,
  limits: [
    documented('document', 'PDF, 100 MB, 300 pages, every page the same size', SOURCES.liDocument),
    safeAreaLimit('5% on every side'),
  ],
  questions: [
    { id: 'audience', label: 'Who is it for', kind: 'text' },
    { id: 'pages', label: 'Number of pages', kind: 'number' },
    { id: 'cover', label: 'Add a cover page', kind: 'toggle' },
    { id: 'cta', label: 'Call to action', kind: 'text' },
  ],
})
