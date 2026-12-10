import type { Job } from '@shared/jobs'
import type { SendMode } from '@shared/blocks-stream'
import type { UserMessage } from '@shared/chat-blocks'
import { fakeBus, fakeJobs, fakeTrash, fakeTurns } from './fakes'
import { createSessionService } from './service'
import { createSessionStore, type SessionStore } from './store'
import { createTabsService } from './tabs-service'

/**
 * Test-only rig for the session service (spec 050). `ops` records every call in order across the
 * store, turns, jobs and trash fakes, so tests can assert the delete order.
 */
export function serviceRig(data: string, jobList: Job[] = []) {
  const ops: string[] = []
  const real = createSessionStore(data)
  const store: SessionStore = {
    ...real,
    update: (id, patch, opts) => {
      ops.push(`store.update:${Object.keys(patch).join(',')}`)
      return real.update(id, patch, opts)
    },
  }
  const bus = fakeBus()
  const running = new Set<string>()
  const turns = fakeTurns(running, ops)
  const jobs = fakeJobs(jobList, ops)
  const trash = fakeTrash(ops)
  const sent: { id: string; message: UserMessage; mode: SendMode }[] = []
  const rig = { refuse: null as Error | null }
  const chat = {
    send: async (id: string, message: UserMessage, mode: SendMode): Promise<void> => {
      ops.push('chat.send')
      if (rig.refuse) throw rig.refuse
      sent.push({ id, message, mode })
    },
  }
  const tabs = createTabsService({
    store,
    markRead: (id) => service.markRead(id),
    changed: bus.sessionsChanged,
  })
  const service = createSessionService({
    dataDir: data,
    store,
    tabs,
    chat,
    turns,
    jobs,
    trash,
    bus,
  })
  return Object.assign(rig, { ops, store, bus, running, turns, jobs, trash, sent, tabs, service })
}
