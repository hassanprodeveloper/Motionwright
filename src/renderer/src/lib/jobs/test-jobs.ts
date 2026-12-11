import type { JobSummary } from '@shared/jobs'

/** Test fixtures for the queue view-models (spec 049). Not shipped code. */
let n = 0
const uuid = (): string => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`

export const S1 = '11111111-1111-4111-8111-111111111111'
export const S2 = '22222222-2222-4222-8222-222222222222'
export const titles = { [S1]: 'Launch video', [S2]: 'Channel logo' }

export const at = (sec: number): string =>
  new Date(Date.UTC(2026, 11, 11, 10, 0, sec)).toISOString()

export const job = (over: Partial<JobSummary> = {}): JobSummary => ({
  id: uuid(),
  sessionId: S1,
  lane: 'render',
  kind: 'video.render',
  label: 'Rendering Launch video',
  status: 'queued',
  waitedOn: true,
  createdAt: at(0),
  ...over,
})
