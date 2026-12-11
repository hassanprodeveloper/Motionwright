import { UiNavigate } from '@shared/ipc/harness/contract-app-control'
import type { ActionDef, Args } from './types'

/** `app_navigate` (AC-4): shows a page or one thing. Runs no handler; it pushes `ui:navigate`. */
export const NAVIGATE_ACTIONS: Record<string, ActionDef> = {
  open: {
    channel: 'ui:navigate',
    tier: 'safe',
    hint: '{ to: "page", page } | { to: "output", outputId } | { to: "element", id } | { to: "job", id } | { to: "session", id }',
    schema: UiNavigate,
    say: () => 'Open a page',
    run: (input, ports) => {
      ports.navigate(UiNavigate.parse(input))
      return Promise.resolve({ opened: true })
    },
  },
}

/** `app_storage` (AC-8): usage, trash and data export. Emptying the trash and exporting ask first. */
export const STORAGE_ACTIONS: Record<string, ActionDef> = {
  storage_usage: {
    channel: 'storage:usage',
    tier: 'safe',
    hint: '{ fresh? }',
    say: () => 'Check storage use',
  },
  list_trash: { channel: 'storage:trashList', tier: 'safe', say: () => 'List the trash' },
  restore_from_trash: {
    channel: 'storage:trashRestore',
    tier: 'safe',
    hint: '{ trashId }',
    say: () => 'Restore something from the trash',
  },
  empty_trash: {
    channel: 'storage:trashEmpty',
    tier: (input) => (input['dryRun'] === true ? 'safe' : 'confirm'),
    hint: '{ trashId? (one item), dryRun? (only measure) }',
    say: (input) =>
      input['trashId']
        ? 'Permanently delete one item from the trash. This cannot be undone.'
        : 'Permanently delete everything in the trash. This cannot be undone.',
  },
  export_data: {
    channel: 'storage:export',
    tier: 'confirm',
    hint: '{}',
    say: () => 'Save a zip of all your app data to a place you choose.',
  },
}

/** Settings that only change how the app looks or behaves for the user alone. */
const SAFE_SETTINGS = new Set(['voicePackSkipped'])

const settingsTier = (input: Args): 'safe' | 'confirm' =>
  Object.keys(input).every((k) => SAFE_SETTINGS.has(k)) ? 'safe' : 'confirm'

/** `app_settings` (AC-9): anything outside UI-only preferences asks first. */
export const SETTINGS_ACTIONS: Record<string, ActionDef> = {
  read_settings: { channel: 'settings:get', tier: 'safe', say: () => 'Read the settings' },
  app_info: { channel: 'app:getInfo', tier: 'safe', say: () => 'Read the app version' },
  change_settings: {
    channel: 'settings:update',
    tier: settingsTier,
    hint: '{ researchEnabled?, maxConcurrentTurns?, voicePackSkipped?, memory? (on | read-only | off), continueAfterBreak? }',
    say: (input) =>
      `Change settings: ${Object.entries(input)
        .map(([k, v]) => `${k} to ${JSON.stringify(v)}`)
        .join(', ')}.`,
  },
}

/** `app_modules` (AC-10): installing, repairing and removing download or delete files, so they ask first. */
export const MODULE_ACTIONS: Record<string, ActionDef> = {
  list_modules: { channel: 'modules:list', tier: 'safe', say: () => 'List the modules' },
  machine_info: { channel: 'machine:info', tier: 'safe', say: () => 'Read the computer details' },
  recheck_modules: {
    channel: 'modules:recheckAll',
    tier: 'safe',
    say: () => 'Check the modules again',
  },
  cancel_module_install: {
    channel: 'modules:cancel',
    tier: 'safe',
    hint: '{ id }',
    say: () => 'Stop a module download',
  },
  install_module: {
    channel: 'modules:install',
    tier: 'confirm',
    hint: '{ id }',
    say: (input) => `Download and install the "${String(input['id'])}" module. It uses disk space.`,
  },
  repair_module: {
    channel: 'modules:repair',
    tier: 'confirm',
    hint: '{ id }',
    say: (input) => `Download the "${String(input['id'])}" module again to repair it.`,
  },
  remove_module: {
    channel: 'modules:remove',
    tier: 'confirm',
    hint: '{ id }',
    say: (input) => `Delete the downloaded files of the "${String(input['id'])}" module.`,
  },
}

/** `app_engine` (AC-11): read only. Login, install, update and terminal stay on the Setup page. */
export const ENGINE_ACTIONS: Record<string, ActionDef> = {
  engine_status: { channel: 'engine:status', tier: 'safe', say: () => 'Check the engine' },
  engine_info: { channel: 'engine:info', tier: 'safe', say: () => 'Read the engine details' },
  engine_usage: { channel: 'engine:usage', tier: 'safe', say: () => 'Check the plan usage' },
  recheck_engine: { channel: 'engine:recheck', tier: 'safe', say: () => 'Check the engine again' },
}
