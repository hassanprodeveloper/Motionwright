import { ELEMENT_ACTIONS } from './actions-library'
import { OUTPUT_ACTIONS } from './actions-outputs'
import { SESSION_ACTIONS } from './actions-sessions'
import { NAVIGATE_ACTIONS } from './actions-system'
import { spec } from './spec-helper'
import type { ToolSpec } from './types'

/** Navigation, chats, outputs and the library. */
export const WORK_TOOLS: readonly ToolSpec[] = [
  spec({
    name: 'app_navigate',
    label: 'Opening a page',
    summary:
      'Open a page of the app (gallery, library, storage, activity, settings) or show one output, element, job or chat.',
    about: 'Moves the app to a page or to one thing, like clicking its menu item.',
    keywords: [
      'open',
      'go to',
      'show',
      'navigate',
      'page',
      'gallery',
      'library',
      'settings',
      'view',
    ],
    examples: ['open my last video', 'take me to the library', 'show the activity page'],
    actions: NAVIGATE_ACTIONS,
  }),
  spec({
    name: 'app_sessions',
    label: 'Managing chats and tabs',
    summary:
      'List, open, close, reorder and rename chat tabs, start a new chat, mark read, or delete a chat (asks first).',
    about: 'Chats (sessions) and the tab strip.',
    keywords: [
      'tab',
      'tabs',
      'chat',
      'session',
      'close',
      'rename',
      'new chat',
      'delete chat',
      'switch',
    ],
    examples: [
      'close the other tabs',
      'rename this chat to Launch',
      'start a new chat',
      'delete that old chat',
    ],
    actions: SESSION_ACTIONS,
  }),
  spec({
    name: 'app_outputs',
    label: 'Managing outputs and collections',
    summary:
      'List, search, rename, delete, roll back or export outputs; create collections and add outputs to them.',
    about: 'The gallery: outputs and collections.',
    keywords: [
      'output',
      'gallery',
      'collection',
      'delete',
      'rename',
      'export',
      'rollback',
      'version',
      'folder',
    ],
    examples: [
      'put these three in a collection called Launch',
      'delete the first render',
      'go back to the previous version',
      'export this video to my desktop',
    ],
    actions: OUTPUT_ACTIONS,
  }),
  spec({
    name: 'app_elements',
    label: 'Managing the library',
    summary:
      'List, search, rename, tag, pin, import or delete library elements (images, logos, fonts, voices, music).',
    about: 'The element library.',
    keywords: ['library', 'element', 'tag', 'pin', 'import', 'delete', 'logo', 'font', 'asset'],
    examples: [
      'save this image to my library',
      'tag my logo as brand',
      'delete the old font',
      'import my music files',
    ],
    actions: ELEMENT_ACTIONS,
  }),
]
