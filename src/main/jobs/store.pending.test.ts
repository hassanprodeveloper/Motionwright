import { randomUUID } from 'node:crypto'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ZodError } from 'zod'
import type { Job } from '@shared/jobs'
import { createJobStore } from './store'
import { sessionA, tmpDataDir } from './test-kit'

const job = (over: Partial<Job> = {}): Job => ({
  id: randomUUID(),
  sessionId: sessionA,
  lane: 'still',
  kind: 'test.work',
  payload: { name: 'poster' },
  label: 'Exporting poster',
  status: 'queued',
  waitedOn: false,
  createdAt: '2026-12-11T10:00:00.000Z',
  ...over,
})

describe('AC-21 job store keeps one JSON file per job', () => {
  it('saves to <data>/jobs/<id>.json and reads it back', async () => {
    const dir = await tmpDataDir()
    const store = createJobStore(dir)
    const j = job()
    await store.save(j)
    const raw: unknown = JSON.parse(await readFile(join(dir, 'jobs', `${j.id}.json`), 'utf8'))
    expect(raw).toMatchObject({ id: j.id, status: 'queued' })
    expect(await store.get(j.id)).toEqual(j)
  })

  it('writes through a temp file and leaves no .tmp behind', async () => {
    const dir = await tmpDataDir()
    const store = createJobStore(dir)
    const j = job()
    await store.save(j)
    await store.save({ ...j, status: 'running', startedAt: '2026-12-11T10:00:01.000Z' })
    expect(await readdir(join(dir, 'jobs'))).toEqual([`${j.id}.json`])
    expect((await store.get(j.id))?.status).toBe('running')
  })

  it('rejects an invalid job and writes nothing', async () => {
    const dir = await tmpDataDir()
    const store = createJobStore(dir)
    await expect(store.save({ ...job(), label: '' })).rejects.toBeInstanceOf(ZodError)
    expect(await store.list()).toEqual([])
  })

  it('returns undefined for an unknown id', async () => {
    expect(await createJobStore(await tmpDataDir()).get(randomUUID())).toBeUndefined()
  })

  it('lists readable jobs and skips corrupt and leftover temp files', async () => {
    const dir = await tmpDataDir()
    const store = createJobStore(dir)
    const a = job()
    const b = job({ status: 'done', endedAt: '2026-12-11T10:01:00.000Z' })
    await store.save(a)
    await store.save(b)
    await mkdir(join(dir, 'jobs'), { recursive: true })
    await writeFile(join(dir, 'jobs', `${randomUUID()}.json`), '{ not json')
    await writeFile(join(dir, 'jobs', `${randomUUID()}.json.tmp`), JSON.stringify(job()))
    const ids = (await store.list()).map((j) => j.id).sort()
    expect(ids).toEqual([a.id, b.id].sort())
  })

  it('removes a job file; removing a missing one is fine', async () => {
    const store = createJobStore(await tmpDataDir())
    const j = job()
    await store.save(j)
    await store.remove(j.id)
    expect(await store.get(j.id)).toBeUndefined()
    await expect(store.remove(j.id)).resolves.toBeUndefined()
  })

  it('lists nothing when the jobs folder does not exist yet', async () => {
    expect(await createJobStore(await tmpDataDir()).list()).toEqual([])
  })
})
