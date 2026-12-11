import { ENGINE_ACTIONS, MODULE_ACTIONS, SETTINGS_ACTIONS, STORAGE_ACTIONS } from './actions-system'
import { spec } from './spec-helper'
import type { ToolSpec } from './types'

/** Storage, settings, modules and the engine. */
export const SYSTEM_TOOLS: readonly ToolSpec[] = [
  spec({
    name: 'app_storage',
    label: 'Managing storage and trash',
    summary:
      'Check disk use, list the trash, restore from it, empty the trash or export all data (these two ask first).',
    about: 'Storage, the trash and data export.',
    keywords: [
      'storage',
      'trash',
      'disk',
      'space',
      'restore',
      'empty',
      'export',
      'backup',
      'usage',
    ],
    examples: [
      'how much space am I using',
      'restore the video I deleted',
      'empty the trash',
      'back up my data',
    ],
    actions: STORAGE_ACTIONS,
  }),
  spec({
    name: 'app_settings',
    label: 'Reading and changing settings',
    summary:
      'Read app settings; change them (research on or off, turns at once; anything that affects privacy asks first).',
    about: 'App settings.',
    keywords: [
      'settings',
      'preference',
      'research',
      'turn on',
      'turn off',
      'limit',
      'privacy',
      'option',
    ],
    examples: [
      'turn on research',
      'what are my settings',
      'allow three chats at once',
      'turn off web access',
    ],
    actions: SETTINGS_ACTIONS,
  }),
  spec({
    name: 'app_modules',
    label: 'Managing modules',
    summary:
      'List modules and their status, recheck them, install, repair or remove a module (downloads ask first).',
    about: 'Downloadable modules such as the voice pack.',
    keywords: [
      'module',
      'install',
      'voice pack',
      'repair',
      'remove',
      'download',
      'recheck',
      'missing',
    ],
    examples: [
      'install the voice module',
      'is ffmpeg installed',
      'repair the broken module',
      'remove the voice pack',
    ],
    actions: MODULE_ACTIONS,
  }),
  spec({
    name: 'app_engine',
    label: 'Checking the engine',
    summary:
      'Check the Claude engine status and plan usage. Login, install and update stay with the user on Setup.',
    about: 'The Claude engine (read only).',
    keywords: ['engine', 'claude', 'usage', 'limit', 'status', 'login', 'plan', 'quota'],
    examples: ['am I logged in to Claude', 'how much of my plan is left', 'is the engine working'],
    actions: ENGINE_ACTIONS,
  }),
]
