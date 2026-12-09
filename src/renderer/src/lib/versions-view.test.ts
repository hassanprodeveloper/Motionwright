import { describe, expect, it } from 'vitest'
import type { MessageBlock } from '@shared/blocks'
import { GenerationSettings } from '@shared/generation'
import type { Version } from '@shared/version'
import {
  rollbackPrompt,
  settingsRows,
  versionRows,
  versionsKey,
  playableFile,
  selectedVersion,
  panelSubtitle,
} from './versions-view'

const v = (n: number, stage: Version['stage'], request?: string): Version => ({
  id: `v${n}`,
  number: n,
  stage,
  createdAt: '2026-12-09T10:30:00.000Z',
  draftFile: `versions/v${n}/draft.mp4`,
  ...(stage === 'final' ? { outputFile: `versions/v${n}/output.mp4` } : {}),
  ...(request ? { request } : {}),
})
const list = [v(3, 'draft', 'Add a logo'), v(2, 'final', 'Slower intro'), v(1, 'final')]

describe('versionRows', () => {
  it('marks only the newest as current and labels stage and request', () => {
    const rows = versionRows(list)
    expect(rows.map((r) => [r.id, r.isCurrent])).toEqual([
      ['v3', true],
      ['v2', false],
      ['v1', false],
    ])
    expect(rows[0]).toMatchObject({ stage: 'Draft', request: 'Add a logo' })
    expect(rows[1]).toMatchObject({ stage: 'Final', request: 'Slower intro' })
    expect(rows[2]?.request).toBe('First version')
    expect(rows[2]?.time).toMatch(/2026/)
  })
})

describe('playableFile', () => {
  it('plays the final when there is one, else the draft', () => {
    expect(playableFile(v(2, 'final'))).toBe('versions/v2/output.mp4')
    expect(playableFile(v(3, 'draft'))).toBe('versions/v3/draft.mp4')
  })
})

describe('rollbackPrompt', () => {
  it('names the versions that will be removed, newest first', () => {
    const p = rollbackPrompt(list, 'v1')
    expect(p?.body).toContain('v3, v2')
    expect(p?.body).toMatch(/trash/i)
    expect(p?.title).toBe('Roll back to v1?')
  })
  it('is undefined for the current version and for unknown ones', () => {
    expect(rollbackPrompt(list, 'v3')).toBeUndefined()
    expect(rollbackPrompt(list, 'v9')).toBeUndefined()
  })
})

describe('settingsRows', () => {
  it('shows kind and destination as locked and skips unset settings', () => {
    const rows = settingsRows(
      GenerationSettings.parse({
        kind: 'video',
        destination: 'youtube-short',
        description: 'Launch teaser',
      }),
    )
    expect(rows).toContainEqual({ label: 'Kind', value: 'Video', isLocked: true })
    expect(rows).toContainEqual({ label: 'Destination', value: 'YouTube Short', isLocked: true })
    expect(rows).toContainEqual({ label: 'Description', value: 'Launch teaser', isLocked: false })
    expect(rows.some((r) => r.label === 'Voice')).toBe(false)
  })
})

describe('versionsKey', () => {
  const result = (id: string, removed?: boolean): MessageBlock => ({
    type: 'result',
    id,
    stage: 'draft',
    versionId: 'v1',
    file: 'f',
    width: 1,
    height: 1,
    removed,
  })
  it('changes when a result arrives, a version is removed or a note is added', () => {
    const a = versionsKey([result('1')])
    expect(versionsKey([result('1'), result('2')])).not.toBe(a)
    expect(versionsKey([result('1', true)])).not.toBe(a)
    expect(versionsKey([result('1'), { type: 'version-note', id: 'n', text: 't' }])).not.toBe(a)
    expect(versionsKey([{ type: 'text', id: 't', role: 'user', text: 'x' }, result('1')])).toBe(a)
  })
})

describe('settingsRows: sound', () => {
  const s = GenerationSettings.parse({
    kind: 'video',
    destination: 'youtube-short',
    voice: 'sample:arlo',
    music: 'generated',
    captions: true,
  })
  it('shows the saved display names instead of ids, and captions', () => {
    const rows = settingsRows(s, { voice: 'Arlo', music: 'Generated music' })
    expect(rows).toContainEqual({ label: 'Voice', value: 'Arlo', isLocked: false })
    expect(rows).toContainEqual({ label: 'Music', value: 'Generated music', isLocked: false })
    expect(rows).toContainEqual({ label: 'Captions', value: 'On', isLocked: false })
  })
  it('says a removed preset voice is no longer available, with the name it had', () => {
    const old = GenerationSettings.parse({ ...s, voice: 'af_heart' })
    expect(settingsRows(old, { voice: 'Heart' })).toContainEqual({
      label: 'Voice',
      value: 'Heart (no longer available)',
      isLocked: false,
    })
    expect(settingsRows(old)).toContainEqual({
      label: 'Voice',
      value: 'No longer available',
      isLocked: false,
    })
  })
  it('falls back to the id for versions made before names were saved', () => {
    expect(settingsRows(s)).toContainEqual({
      label: 'Voice',
      value: 'sample:arlo',
      isLocked: false,
    })
  })
})

describe('selectedVersion', () => {
  it('is the picked version, else the newest, else nothing', () => {
    expect(selectedVersion(list, 'v1')?.id).toBe('v1')
    expect(selectedVersion(list)?.id).toBe('v3')
    expect(selectedVersion(list, 'gone')?.id).toBe('v3')
    expect(selectedVersion([])).toBeUndefined()
  })
})

describe('panelSubtitle', () => {
  it('names the kind and when the shown version was made', () => {
    expect(panelSubtitle('Video', list[1])).toMatch(/^Video · Updated .*2026/)
  })
  it('says nothing was made yet without a version', () => {
    expect(panelSubtitle('Video', undefined)).toBe('Video · Nothing made yet')
  })
})
