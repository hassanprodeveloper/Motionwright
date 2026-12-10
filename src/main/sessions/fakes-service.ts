import type { Job } from '@shared/jobs'
import type { SendMode } from '@shared/blocks-stream'
import type { UserMessage } from '@shared/chat-blocks'
import { join } from 'node:path'
import { fakeBus, fakeJobs, fakeTrash, fakeTurns, steppingClock } from './fakes'
import { createSessionService } from './service'
import { createSessionStore, type SessionPatch, type SessionStore } from './store'
import { createTabsService } from './tabs-service'

/**
 * Test-only rig for the session service (spec 050). `ops` records every call in order across the
 * store, turns, jobs and trash fakes, so tests can assert the delete order.
 */
export function serviceRig(data: string, jobList: Job[] = [], clock = steppingClock()) {
  const ops: string[] = []
  const real = createSessionStore(data, clock)
  const label = (p: SessionPatch): string => `store.update:${Object.keys(p).join(',')}`
  const store: SessionStore = {
    ...real,
    // Recorded inside the lock, when the patch is applied, so the order is the real write order.
    update: (id, patch, opts) =>
      real.update(
        id,
        (s) => {
          const p = typeof patch === 'function' ? patch(s) : patch
          ops.push(label(p))
          return p
        },
        opts,
      ),
    writeTabs: async (tabs) => {
      ops.push('tabs.write')
      await real.writeTabs(tabs)
    },
  }
  const bus = fakeBus()
  const running = new Set<string>()
  const base = fakeTurns(running, ops)
  // Snapshots `waitingOn` when the turn is cancelled, so tests see it was cleared first.
  const turns = {
    ...base,
    cancel: async (id: string): Promise<void> => {
      const s = await real.get(id)
      ops.push(`waitingOn=${s?.state.waitingOn.length ?? 'gone'}`)
      await base.cancel(id)
    },
  }
  const jobs = fakeJobs(jobList, ops)
  const trash = fakeTrash(ops, join(data, '.fake-trash'))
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
  return Object.assign(rig, {
    ops,
    store,
    bus,
    running,
    turns: base,
    jobs,
    trash,
    sent,
    tabs,
    service,
  })
}
