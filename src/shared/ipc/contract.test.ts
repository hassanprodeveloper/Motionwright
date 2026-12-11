import { describe, expect, it } from 'vitest'
import { contractParts, ipcContract, ipcEvents, keptEvents } from './contract'
import { harnessEvents } from './harness/contract'

const duplicates = (names: string[]) => names.filter((n, i) => names.indexOf(n) !== i)

describe('ipcContract', () => {
  it('no channel name appears in two parts', () => {
    const names = contractParts.flatMap((part) => Object.keys(part))
    expect(duplicates(names)).toEqual([])
    expect(Object.keys(ipcContract)).toHaveLength(names.length)
  })

  it('no event name appears twice', () => {
    expect(duplicates([...Object.keys(harnessEvents), ...Object.keys(keptEvents)])).toEqual([])
  })

  it('names every channel and event as <domain>:<action>', () => {
    for (const name of [...Object.keys(ipcContract), ...Object.keys(ipcEvents)])
      expect(name).toMatch(/^[a-z]+:[a-zA-Z]+$/)
  })

  it('serves settings:get and app:getInfo from the harness app contract only', () => {
    const owners = contractParts.filter((p) => 'settings:get' in p || 'app:getInfo' in p)
    expect(owners).toHaveLength(1)
  })
})

describe('kept channels', () => {
  it('declares the engine readiness and module channels and their events', () => {
    for (const c of ['engine:status', 'engine:recheck', 'engine:installCommand', 'modules:list'])
      expect(Object.keys(ipcContract)).toContain(c)
    for (const e of ['engine:statusChanged', 'modules:changed'])
      expect(Object.keys(ipcEvents)).toContain(e)
  })

  it('requires an id to install a module', () => {
    expect(ipcContract['modules:install'].input.safeParse({}).success).toBe(false)
  })
})
