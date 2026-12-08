import type { ToolName } from '@shared/agent-tools'

/** Agent-facing tool text. It is prompt material, so it is versioned and tested like code (ADR 0011). */
export const TOOL_DESCRIPTIONS: Record<ToolName, string> = {
  show_form:
    'Show the user a short form (text, textarea, select, toggle fields) when you need several answers at once. Prefer this to a long chat. Then wait for the submission.',
  show_choices:
    'Show the user a set of options to pick from (at least two). Use it for a decision with a few clear answers. Then wait.',
  show_plan:
    'Show the user the plan for the output: a title, a short summary and the steps or scenes. The user approves it or asks for changes. Use it once your questions are answered.',
  open_panel:
    'Show a button that opens the voices, music or brand kit panel, when the user needs to add or pick one there.',
  update_settings:
    'Update this generation’s settings: description, style, voice, music. The kind and the destination are locked and cannot be changed; do not try.',
  record_decision: 'Record a decision the user and you agreed on, in one short sentence.',
  record_feedback:
    'Record a correction or preference the user gave you, in one short sentence, so you never repeat the mistake.',
  write_files:
    'Write or replace files of the composition. Paths are relative to the composition folder (the entry file is index.html). Only after the plan is approved. Each call overwrites the files it names.',
  render:
    'Render a quick draft of the composition for the user to watch. The composition is checked first: the first call may return design errors instead of rendering, so fix them and call again. It waits until the render finishes and returns the result, or the error text if it failed; then fix the files with write_files and call render again. Only after the plan is approved. Never use it for the final video: the app renders that after the user approves the draft.',
}
