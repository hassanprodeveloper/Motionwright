import type { ActionDef } from './types'

/** `app_elements`: the element library (AC-7). Deleting and importing ask first. */
export const ELEMENT_ACTIONS: Record<string, ActionDef> = {
  list_elements: {
    channel: 'elements:list',
    tier: 'safe',
    hint: '{ kind? }',
    say: () => 'List library elements',
  },
  search_elements: {
    channel: 'elements:search',
    tier: 'safe',
    hint: '{ query, kinds?, limit? }',
    say: () => 'Search the library',
  },
  element_usage: {
    channel: 'elements:usage',
    tier: 'safe',
    hint: '{ id }',
    say: () => 'Check where an element is used',
  },
  rename_element: {
    channel: 'elements:rename',
    tier: 'safe',
    hint: '{ id, name }',
    say: () => 'Rename an element',
  },
  set_element_tags: {
    channel: 'elements:setTags',
    tier: 'safe',
    hint: '{ id, tags }',
    say: () => 'Change the tags of an element',
  },
  pin_output_as_element: {
    channel: 'elements:pinOutput',
    tier: 'safe',
    hint: '{ sessionId, outputId, versionId?, kind, name? }',
    say: () => 'Save an output to the library',
  },
  delete_element: {
    channel: 'elements:delete',
    tier: 'confirm',
    hint: '{ id }',
    say: async (input, invoke) => {
      const list = await invoke('elements:list', {}).catch(() => [])
      const match = Array.isArray(list)
        ? (list as { id?: unknown; name?: unknown }[]).find((e) => e.id === input['id'])
        : undefined
      const name = typeof match?.name === 'string' ? `"${match.name}"` : 'this element'
      return `Move ${name} to the trash. Copies already made from it stay.`
    },
  },
  import_elements: {
    channel: 'elements:import',
    tier: 'confirm',
    hint: '{ kind }',
    say: (input) =>
      `Open a file picker so you can add ${String(input['kind'])} files to the library.`,
  },
}
