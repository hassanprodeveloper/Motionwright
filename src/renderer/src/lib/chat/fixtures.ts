import type { ChatBlock } from '@shared/chat-blocks'
import type { SessionEvent } from '@shared/session-events'

/** Test-only chat fixtures for spec 050's renderer tests. */
export const SID = '11111111-1111-4111-8111-111111111111'
export const OTHER = '22222222-2222-4222-8222-222222222222'

export const text = (id: string, role: 'user' | 'agent', body: string): ChatBlock => ({
  type: 'text',
  id,
  role,
  text: body,
})

export const blockEvent = (seq: number, block: ChatBlock, sessionId = SID): SessionEvent => ({
  sessionId,
  seq,
  type: 'block',
  block,
})
export const patchEvent = (
  seq: number,
  id: string,
  patch: Record<string, unknown>,
): SessionEvent => ({
  sessionId: SID,
  seq,
  type: 'patch',
  id,
  patch,
})

export const everyKind: ChatBlock[] = [
  text('u1', 'user', 'Make a thumbnail'),
  text('a1', 'agent', 'Sure, a few questions first.'),
  {
    type: 'questions',
    id: 'q1',
    questions: [
      {
        id: 'style',
        header: 'Style',
        question: 'Which style?',
        allowOther: true,
        options: [
          { id: 'bold', label: 'Bold' },
          { id: 'calm', label: 'Calm' },
        ],
      },
    ],
  },
  {
    type: 'plan',
    id: 'p1',
    title: 'Thumbnail plan',
    summary: 'One image',
    steps: [{ title: 'Draft layout' }],
  },
  {
    type: 'job',
    id: 'j1',
    jobId: '33333333-3333-4333-8333-333333333333',
    lane: 'still',
    label: 'Rendering thumbnail',
  },
  {
    type: 'output',
    id: 'o1',
    outputId: '44444444-4444-4444-8444-444444444444',
    versionId: 'v1',
    kind: 'image',
    title: 'Launch thumbnail',
  },
  { type: 'note', id: 'n1', text: 'Resumed: render finished' },
  { type: 'error', id: 'e1', message: 'The engine stopped', canRetry: true },
]
