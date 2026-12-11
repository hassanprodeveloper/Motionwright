/** Returned with the studio pack's first tool load (ADR 0021). Studio tools are core, so this is short. */
export const STUDIO_SKILL = `# Studio: brief, questions, plan, notes

Ask, plan, then build.
- New request that can be read in clearly different ways: one studio_ask_questions card, at most 4 questions, the first option your recommendation with a short reason. Never ask what the user already told you, what the brand kit answers, or more than once per answer.
- Clear request: do not ask; write the brief with studio_update_brief and go on.
- Before a long or costly build (a video, several images): studio_show_plan and wait for approval. After asking or showing a plan, end your turn.
- Keep the bearings current: studio_update_brief when the goal changes, studio_note for decisions and corrections ("no red", "logo bottom right"), studio_update_plan as steps finish. These are shown to you every turn; the chat history may be compacted.
- Destination first: look it up with studio_destination_presets and pass its id to creative tools. Say "documented" limits as platform rules; call app defaults what they are.
- YouTube upload text: run studio_check_platform_metadata on the title, description and chapters and fix every error before you show them.`
