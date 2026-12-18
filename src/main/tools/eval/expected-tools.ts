/**
 * Non-core tool names the search eval expects packs to ship (spec 048, "Cross-workstream requests").
 * Fixed by the lead (docs/BUILD-PLAN.md, Kernel v2 decisions). Core tools are not here: `tools_find` never
 * returns them. A pack that renames a tool updates this list and the case files in the same commit.
 */
export const EXPECTED_TOOLS = {
  video: [
    'video_write',
    'video_render_draft',
    'video_render_final',
    'video_verify',
    'video_join',
    'video_transcribe',
    'video_broll',
    'video_batch',
  ],
  'image-design': ['image_write', 'image_export', 'image_verify'],
  logo: ['logo_create', 'logo_refine', 'logo_export', 'logo_verify'],
  'brand-kit': [
    'brand_create',
    'brand_update',
    'brand_get',
    'brand_list',
    'brand_apply',
    'brand_suggest_palette',
    'brand_tint_scale',
    'brand_suggest_fonts',
    'brand_use_font',
    'brand_draft',
  ],
  audio: [
    'audio_voiceover',
    'audio_use_recording',
    'audio_music',
    'audio_captions',
    'audio_list_voices',
    'audio_soundtrack',
  ],
  motion: ['motion_recipes_find', 'motion_recipe_read'],
  research: ['research_search_web', 'research_fetch_page'],
  studio: ['studio_check_platform_metadata', 'studio_destination_presets'],
  jobs: [
    'jobs_cancel',
    'jobs_pause_session',
    'jobs_continue_session',
    'jobs_stop_session',
    'jobs_update',
  ],
  app: [
    'app_navigate',
    'app_sessions',
    'app_outputs',
    'app_elements',
    'app_storage',
    'app_settings',
    'app_modules',
    'app_engine',
  ],
} as const

/** Core tools of the packs; with the 3 discovery tools the fixed core set is 12 of MAX_CORE_TOOLS (12). */
export const EXPECTED_CORE_TOOLS = [
  'studio_ask_questions',
  'studio_show_plan',
  'studio_update_brief',
  'studio_update_plan',
  'studio_note',
  'jobs_status',
  'memory_save',
  'memory_forget',
  'memory_read',
] as const

export type ExpectedTool = (typeof EXPECTED_TOOLS)[keyof typeof EXPECTED_TOOLS][number]
