import { describe, expect, it } from 'vitest'
import { ipcContract, ipcEvents } from './contract'
import { MAX_RECORDING_BYTES } from './contract-voices'

describe('ipcContract', () => {
  it('rejects an empty ping message', () => {
    expect(ipcContract['app:ping'].input.safeParse({ message: '' }).success).toBe(false)
  })

  it('accepts a valid ping message', () => {
    expect(ipcContract['app:ping'].input.parse({ message: 'hi' })).toEqual({ message: 'hi' })
  })

  it('names every channel as <domain>:<action>', () => {
    for (const channel of Object.keys(ipcContract)) expect(channel).toMatch(/^[a-z]+:[a-zA-Z]+$/)
  })
})

describe('claude and settings channels', () => {
  it('declares the readiness channels and the status event', () => {
    for (const c of [
      'claude:status',
      'claude:recheck',
      'claude:login',
      'claude:install',
      'claude:update',
      'claude:openTerminal',
      'claude:installCommand',
      'settings:get',
    ])
      expect(Object.keys(ipcContract)).toContain(c)
    expect(Object.keys(ipcEvents)).toContain('claude:statusChanged')
  })
})

describe('module channels', () => {
  it('declares setup channels and the change event', () => {
    for (const c of [
      'machine:info',
      'modules:list',
      'modules:install',
      'modules:cancel',
      'modules:repair',
      'modules:recheckAll',
    ])
      expect(Object.keys(ipcContract)).toContain(c)
    expect(Object.keys(ipcEvents)).toContain('modules:changed')
  })

  it('requires an id to install', () => {
    expect(ipcContract['modules:install'].input.safeParse({}).success).toBe(false)
  })
})

describe('generation and chat channels', () => {
  it('declares them and the chat event', () => {
    for (const c of [
      'generations:create',
      'generations:list',
      'generations:get',
      'chat:open',
      'chat:send',
      'chat:retry',
      'chat:cancel',
    ])
      expect(Object.keys(ipcContract)).toContain(c)
    expect(Object.keys(ipcEvents)).toContain('chat:event')
  })
  it('validates ids and messages at the boundary', () => {
    expect(
      ipcContract['chat:send'].input.safeParse({ id: 'nope', message: { kind: 'text', text: 'x' } })
        .success,
    ).toBe(false)
    expect(
      ipcContract['chat:send'].input.safeParse({
        id: '3f2b8c1e-5d6a-4b7c-9e8f-0a1b2c3d4e5f',
        message: { kind: 'text', text: ' ' },
      }).success,
    ).toBe(false)
  })
})

describe('render channels', () => {
  it('declares cancel and retry, keyed by generation id', () => {
    for (const c of ['render:cancel', 'render:retry']) expect(Object.keys(ipcContract)).toContain(c)
    expect(ipcContract['render:cancel'].input.safeParse({ id: 'nope' }).success).toBe(false)
    expect(
      ipcContract['render:retry'].input.safeParse({ id: '3f2b8c1e-5d6a-4b7c-9e8f-0a1b2c3d4e5f' })
        .success,
    ).toBe(true)
  })
})

describe('version channels', () => {
  const id = '3f2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f10'
  it('declares list, detail and rollback', () => {
    for (const c of ['versions:list', 'versions:detail', 'versions:rollback'])
      expect(Object.keys(ipcContract)).toContain(c)
  })
  it('accepts only real version ids for a roll back', () => {
    expect(ipcContract['versions:rollback'].input.safeParse({ id, to: 'v1' }).success).toBe(true)
    expect(ipcContract['versions:rollback'].input.safeParse({ id, to: '../x' }).success).toBe(false)
    expect(ipcContract['versions:rollback'].input.safeParse({ id, to: 'v0' }).success).toBe(false)
  })
})

const libraryId = '3f2b8c1e-5d6a-4b7c-9e8f-0a1b2c3d4e5f'
describe('library channels', () => {
  it('declares the six channels', () => {
    for (const c of [
      'library:list',
      'library:import',
      'library:rename',
      'library:usage',
      'library:delete',
      'library:previewUrl',
    ])
      expect(Object.keys(ipcContract)).toContain(c)
    expect(
      ipcContract['library:rename'].input.safeParse({ library: 'voices', id: libraryId, name: '' })
        .success,
    ).toBe(false)
    expect(ipcContract['library:list'].input.safeParse({ library: 'nope' }).success).toBe(false)
  })
})

describe('attachment channels (spec 026)', () => {
  const id = '3f2b8a1e-9c4d-4e7a-8b1f-0a2c4d6e8f10'
  it('takes bytes as a Uint8Array and a known source only', () => {
    const { input } = ipcContract['attachments:add']
    expect(
      input.safeParse({ id, name: 'a.png', data: new Uint8Array(3), source: 'paste' }).success,
    ).toBe(true)
    expect(input.safeParse({ id, name: 'a.png', data: 'abc', source: 'paste' }).success).toBe(false)
    expect(
      input.safeParse({ id, name: 'a.png', data: new Uint8Array(3), source: 'x' }).success,
    ).toBe(false)
  })
  it('limits the library pick and checks ids', () => {
    const { input } = ipcContract['attachments:fromLibrary']
    expect(input.safeParse({ id, mediaIds: [] }).success).toBe(false)
    expect(input.safeParse({ id, mediaIds: ['../x'] }).success).toBe(false)
    expect(input.safeParse({ id, mediaIds: [id] }).success).toBe(true)
  })
})

describe('recorded own voice (spec 038)', () => {
  const { input } = ipcContract['voices:addOwnFromRecording']
  it('takes wav bytes up to the size cap and a rights flag', () => {
    expect(input.safeParse({ data: new Uint8Array(10), rightsConfirmed: true }).success).toBe(true)
    expect(input.safeParse({ data: 'abc', rightsConfirmed: true }).success).toBe(false)
    expect(
      input.safeParse({ data: new Uint8Array(MAX_RECORDING_BYTES + 1), rightsConfirmed: true })
        .success,
    ).toBe(false)
    expect(input.safeParse({ data: new Uint8Array(10) }).success).toBe(false)
  })
})
