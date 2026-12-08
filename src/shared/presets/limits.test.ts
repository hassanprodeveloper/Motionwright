import { describe, expect, it } from 'vitest'
import { checkLimits } from './limits'
import { presetOf } from './index'
import type { DestinationId } from './schema'

type Row = {
  id: DestinationId
  input: { durationSec?: number; count?: number; bytes?: number }
  level: 'info' | 'warn' | 'error' | null
  field?: string
  status?: 'documented' | 'unverified'
  text?: RegExp
}

const rows: Row[] = [
  { id: 'youtube-video', input: { durationSec: 180 }, level: null },
  {
    id: 'youtube-video',
    input: { durationSec: 181 },
    level: 'error',
    field: 'duration',
    text: /app limit of 180/,
  },
  { id: 'youtube-short', input: { durationSec: 180 }, level: null },
  {
    id: 'youtube-short',
    input: { durationSec: 200 },
    level: 'error',
    status: 'documented',
    text: /YouTube Short/,
  },
  { id: 'instagram-reel', input: { durationSec: 90 }, level: null },
  {
    id: 'instagram-reel',
    input: { durationSec: 95 },
    level: 'error',
    status: 'unverified',
    text: /app default, not confirmed by the platform/,
  },
  { id: 'instagram-reel', input: { durationSec: 2 }, level: 'warn', text: /shorter/i },
  { id: 'ad', input: { durationSec: 60 }, level: null },
  {
    id: 'ad',
    input: { durationSec: 61 },
    level: 'error',
    status: 'unverified',
    text: /app default/,
  },
  { id: 'instagram-carousel', input: { count: 10 }, level: null },
  {
    id: 'instagram-carousel',
    input: { count: 11 },
    level: 'error',
    field: 'count',
    text: /app limit of 10/,
  },
  {
    id: 'instagram-carousel',
    input: { count: 21 },
    level: 'error',
    status: 'documented',
    text: /Instagram carousel/,
  },
  { id: 'linkedin-document', input: { count: 20 }, level: null },
  { id: 'linkedin-document', input: { count: 21 }, level: 'error', text: /app limit of 20/ },
  {
    id: 'linkedin-document',
    input: { count: 301 },
    level: 'error',
    status: 'documented',
    text: /LinkedIn document/,
  },
  {
    id: 'linkedin-document',
    input: { bytes: 100_000_001 },
    level: 'error',
    field: 'bytes',
    status: 'documented',
  },
  { id: 'linkedin-post', input: { bytes: 5_000_001 }, level: 'error', field: 'bytes' },
  { id: 'instagram-post', input: { bytes: 1_000_000 }, level: null },
  { id: 'poster', input: { durationSec: 999, count: 99 }, level: null },
]

describe('checkLimits', () => {
  it.each(rows)('$id $input -> $level', (row) => {
    const out = checkLimits(presetOf(row.id), row.input)
    if (row.level === null) return expect(out).toEqual([])
    const first = out[0]
    expect(first?.level).toBe(row.level)
    if (row.field) expect(first?.field).toBe(row.field)
    if (row.status) expect(first?.status).toBe(row.status)
    if (row.text) expect(first?.message).toMatch(row.text)
  })

  it('returns nothing when no measurement is given', () => {
    expect(checkLimits(presetOf('youtube-short'), {})).toEqual([])
  })
})
