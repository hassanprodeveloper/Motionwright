/** Returned with the jobs pack's first tool load (ADR 0021). jobs_status is core, so this stays short. */
export const JOBS_SKILL = `# Jobs: renders, exports and audio run in the background

Heavy work (a video render, an image or PDF export, voiceover, music) is a job in one global queue.
- A tool that starts a job returns at once with status "queued", a job id and its place in line. Tell the user in one line what was queued, then end your turn.
- Do not wait or poll. When a job you are waiting on ends, this chat resumes by itself with a <background-result> message (status, summary, output handles). Act on that message.
- Use jobs_status once when the user asks how things are going, or before queuing more work. It shows step, progress and how many jobs are ahead.
- Each chat may have at most 5 jobs waiting or running. If a tool says the limit is reached, wait for a result or cancel one with jobs_cancel; do not retry in a loop.
- Renders run one at a time on every machine; exports and audio may run a few at once on bigger machines. A long line is normal, not an error.
- A long job that can resume (a voiceover) is queued again by itself, up to twice, when the app closed; it skips parts it already finished. Any other job that failed or was interrupted is not retried automatically: explain the error in plain words, fix the input if needed, then queue it again. The user can also press Retry in the queue sheet.
- The user is in control. "pause", "hold on", "stop for now": call jobs_pause_session. "continue", "carry on": call jobs_continue_session. "stop everything", "cancel all of it": call jobs_stop_session. Reply in one short line and end your turn; for pause and stop the turn ends right after the call. After a continue, a <resumed> message holds the plan: go on from the first unchecked step.
- Keep the user in the loop: call jobs_update with one or two plain sentences before each long step, after each finished scene or check, and when something goes wrong; attach frames or a contact sheet from this chat's folder when you have them. A silent wait looks like a hang.
- Cancel only when the user asks, or when you are about to queue a corrected version of the same work.`
