const OWN_PACK = 'The agent has its own tools for this (brand_*).'
const JOBS = 'Queue control comes from the jobs tools (spec 054), not app_*.'
const USER_ONLY = 'Login, install, update and the terminal stay with the user on the Setup page.'
const COMPOSER =
  'Part of the chat composer: the agent never messages or controls its own turn here.'
const BYTES = 'Takes file bytes or a native picker for the user; the agent has no such files.'

/**
 * Harness channels the agent never reaches through an app tool, each with the reason (spec 056 AC-16).
 * A new channel must be mapped to an `app_*` action or listed here, or the coverage test fails.
 */
const MEMORY =
  "The agent uses memory_save, memory_forget and memory_read; the Memory page is the user's own control (spec 055)."

const PAUSE =
  'The agent pauses, continues and stops through jobs_pause_session, jobs_continue_session and jobs_stop_session (spec 054).'

const DICTATION =
  'Voice dictation is the user talking into their own composer, with their microphone, models and keys (spec 060).'

export const NOT_FOR_AGENT: Readonly<Record<string, string>> = {
  'jobs:pause': PAUSE,
  'jobs:continue': PAUSE,
  'jobs:pauseAll': "Pausing every chat is the user's own control (queue sheet).",
  'jobs:resumeAll': "Releasing every chat is the user's own control (queue sheet).",
  'jobs:queueState': PAUSE,
  'chat:cancelWait': COMPOSER,
  'memory:list': MEMORY,
  'memory:get': MEMORY,
  'memory:update': MEMORY,
  'memory:delete': MEMORY,
  'memory:clear': MEMORY,
  'memory:undo': MEMORY,
  'memory:setChatOff': MEMORY,
  'chat:open': COMPOSER,
  'chat:send': COMPOSER,
  'chat:cancelQueued': COMPOSER,
  'chat:cancel': COMPOSER,
  'chat:retry': COMPOSER,
  'engine:login': USER_ONLY,
  'engine:install': USER_ONLY,
  'engine:update': USER_ONLY,
  'engine:openTerminal': USER_ONLY,
  'engine:installCommand': USER_ONLY,
  'tools:list': 'The agent finds tools with tools_find.',
  'jobs:list': JOBS,
  'jobs:get': JOBS,
  'jobs:cancel': JOBS,
  'jobs:retry': JOBS,
  'brand:list': OWN_PACK,
  'brand:get': OWN_PACK,
  'brand:delete': OWN_PACK,
  'brand:usePalette': 'A button on the palette card: the agent never applies a palette itself (spec 057).',
  'brand:setKitFont': 'The agent changes a saved kit with brand_update and brand_use_font (spec 057).',
  'brand:addKitFontFile': BYTES,
  'fonts:list': OWN_PACK,
  'fonts:use': 'A button on the font card: the agent uses brand_use_font (spec 057).',
  'fonts:addFile': BYTES,
  'attachments:add': BYTES,
  'attachments:pick': BYTES,
  'attachments:fromElements': COMPOSER,
  'attachments:discard': COMPOSER,
  'attachments:promote': COMPOSER,
  'elements:add': BYTES,
  'storage:exportCancel': 'Cancels a save dialog progress bar the user is watching.',
  'activity:list': 'The agent reads its own work with jobs_status.',
  'dictation:cancel': DICTATION,
  'dictation:cancelCleanUp': DICTATION,
  'dictation:cancelDownload': DICTATION,
  'dictation:catalog': DICTATION,
  'dictation:cleanUp': DICTATION,
  'dictation:clearCompatibleProvider': DICTATION,
  'dictation:clearOpenAiKey': DICTATION,
  'dictation:compatibleProvider': DICTATION,
  'dictation:deleteModel': DICTATION,
  'dictation:downloadModel': DICTATION,
  'dictation:feed': DICTATION,
  'dictation:micPermission': DICTATION,
  'dictation:modelStates': DICTATION,
  'dictation:openAiKeyStatus': DICTATION,
  'dictation:saveCompatibleProvider': DICTATION,
  'dictation:saveOpenAiKey': DICTATION,
  'dictation:start': DICTATION,
  'dictation:stop': DICTATION,
  'app:confirm': 'The user clicking a confirmation card; the agent can never approve for the user.',
}
