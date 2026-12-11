import { z } from 'zod'
import type { ActionDef } from './types'
import { nameOf } from './util'

/** `app_sessions`: chats and tabs (AC-5). Only deleting a chat asks first. */
export const SESSION_ACTIONS: Record<string, ActionDef> = {
  list_sessions: { channel: 'sessions:list', tier: 'safe', say: () => 'List the chats' },
  get_session: {
    channel: 'sessions:get',
    tier: 'safe',
    hint: '{ id }',
    say: () => 'Read one chat',
  },
  list_tabs: { channel: 'sessions:tabs', tier: 'safe', say: () => 'List the open tabs' },
  open_tab: {
    channel: 'sessions:openTab',
    tier: 'safe',
    hint: '{ id, closeId? }',
    say: () => 'Open a tab',
  },
  activate_tab: {
    channel: 'sessions:activateTab',
    tier: 'safe',
    hint: '{ id }',
    say: () => 'Switch to a tab',
  },
  close_tab: {
    channel: 'sessions:closeTab',
    tier: 'safe',
    hint: '{ id }',
    say: () => 'Close a tab',
  },
  reorder_tabs: {
    channel: 'sessions:reorderTabs',
    tier: 'safe',
    hint: '{ open: [ids] }',
    say: () => 'Reorder the tabs',
  },
  rename_session: {
    channel: 'sessions:rename',
    tier: 'safe',
    hint: '{ id, title }',
    say: () => 'Rename a chat',
  },
  new_chat: {
    channel: 'sessions:create',
    tier: 'safe',
    hint: '{}',
    schema: z.object({}),
    say: () => 'Start a new empty chat',
  },
  mark_read: {
    channel: 'sessions:markRead',
    tier: 'safe',
    hint: '{ id }',
    say: () => 'Mark a chat as read',
  },
  delete_session: {
    channel: 'sessions:delete',
    tier: 'confirm',
    hint: '{ id }',
    say: async (input, invoke) => {
      const name = await nameOf(invoke, 'sessions:get', { id: input['id'] }, 'title', 'this chat')
      return `Move ${name} and its work to the trash. You can restore it from Storage for a while.`
    },
  },
}
