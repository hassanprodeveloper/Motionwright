import { VIDEO_TARGETS } from '@shared/design-targets'

const pct = (n: number): string => `${Math.round(n * 100)}%`
const targets = Object.values(VIDEO_TARGETS)
  .map(
    (t) =>
      `- ${t.id}: ${t.canvas.width}x${t.canvas.height}, ${t.fps} fps, max ${t.maxSeconds} s, safe area top ${pct(t.safe.top)} bottom ${pct(t.safe.bottom)} sides ${pct(t.safe.left)}`,
  )
  .join('\n')

/** Internal guidance returned with the pack's first tool load (ADR 0021). */
export const VIDEO_SKILL = `Motion-graphics video with HyperFrames (HTML + CSS + GSAP rendered to MP4).

Workflow
1. Agree the idea, length, target and script before building (studio tools for questions and the plan).
2. video_write the composition into one work folder (name like launch-video). Edits: send only changed files, each complete.
3. video_render_draft, end your turn; you resume when it finishes.
4. video_verify the draft. Fix every error and re-render; at most 3 verify passes, then show the user what is left.
5. Ask the user to review. After an explicit approval, video_render_final with the same outputId.

Targets
${targets}
Keep all text, captions and logos inside the safe area. The platform's own buttons cover the rest.

Composition contract (the renderer refuses anything else)
- index.html root: <div id="root" data-composition-id="main" data-start="0" data-duration="SECONDS" data-width="W" data-height="H">.
- html, body exactly W x H, margin 0, overflow hidden, solid background (the only exception is a transparent render: see Transparent output).
- Every timed element: class="clip" data-start data-duration data-track-index. Clips must end inside the root duration.
- One paused GSAP timeline: const tl = gsap.timeline({ paused: true }); ...; window.__timelines["main"] = tl; tl.seek(0).
- GSAP only from https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js. No other remote files. Images only from files placed in the work folder (assets/). Brand fonts via @font-face from placed font files, else system fonts.

Timing (motion design)
- Hook in the first 1-2 s: the key promise or a bold visual, never a slow logo reveal.
- Text must stay on screen long enough to read: about 3 words per second plus 1 s, never under 1.5 s.
- One idea per scene; 3-6 s per scene for explainers, 1-2 s cuts for energetic promos.
- Entrances 0.3-0.6 s with ease "power3.out" or "expo.out"; exits faster (0.2-0.4 s, "power2.in"). Stagger lists by 0.05-0.12 s.
- Overlap scene transitions by 0.2-0.4 s so nothing pops to an empty frame. Avoid linear easing except for continuous motion.
- End with the call to action or logo held at least 2 s.
- With a voiceover, time scenes to the sentence times the audio tool returns and set data-duration to the soundtrack length.

Design
- One focal point per frame, large type (headline at least 6% of the canvas height), one accent colour, at most two font families, generous margins.
- Contrast: text 4.5:1 against what is behind it (3:1 for very large text). Add a scrim over photos.
- No emoji as icons, no purple-to-blue default gradients, no lorem ipsum. Never copy another creator's design, text or footage.
- With a brand kit applied: only its palette colours (black and white allowed) and its heading/body fonts. Verify fails anything else.

Transparent output (lower thirds, overlays, stingers)
- Pass alpha: true to video_render_draft / video_render_final: the file is a WebM (VP9 with alpha) by default, or a ProRes 4444 .mov with alphaFormat "prores" (for editors; the app cannot preview it, export it instead).
- Only then may html, body and the root have no background. Never set a background on html, body or the root: the transparent area must be genuinely empty. Colour only the lower third or overlay elements themselves. video_verify fails a transparent render whose page has a background.
- Do not use full-frame scrims, vignettes or background gradients. Soft shadows and glows fade to transparent, which is fine. Render the draft and the final with the same alpha setting.
- Previews in the app and the contact sheet show transparency as a checkerboard where the verify frames are made; the video player shows the page colour behind the clip.

Long videos (longer than the target's max, up to 30 min): build in segments
1. Voiceover first: audio_voiceover for the whole script (it is made in parts, so length is fine); end your turn and read the sentence times it returns.
2. Plan one segment per scene group from those times; each segment stays within the target's max seconds and starts where the previous one ended. Add one plan step per segment (studio_update_plan) so you can carry on after a break.
3. video_write each segment with segment 1, 2, 3 ... (own folder work/video/<name>/segments/<n>; same name, same target), then video_render_draft (or final) once per segment with that segment; segments render at the same time as far as the queue allows.
4. video_verify every segment render and fix it before moving on.
5. video_join with the segment count, the voiceover as audio and stage final: one video with one voiceover track over the whole length. A missing segment render is named in the error; render it and join again.
6. video_verify the joined video, then show the user.

B-roll over footage (the user's own talking-head recording)
1. Read the recipe overlay-talking-head-broll (motion_recipe_read) first.
2. video_transcribe the uploaded video (word times, offline); end your turn and read the lines with their seconds.
3. Plan line by line: speaker only, overlay card, or full-frame cutaway; a graphic starts 0.2 s before its key word and holds at least 1.5 s.
4. video_write the graphics as a normal composition as long as the footage (time t of it shows at time t of the footage) and render it with video_render_final.
5. video_broll with source (the upload), overlay (that render) and the placements; the original sound is kept. Then video_verify and show the user.

Batch (one template, many videos: ad variants, per-person recaps)
- Write ONE template with video_write whose index.html has <script src="row.js"></script> before your own script and reads const row = window.__ROW (row.headline, row.price ...). Column names are simple identifiers; values are plain text, never markup.
- video_batch with rows (array of objects) or csv text, at most 50 rows, stage draft first. All videos land as versions of ONE output; labelColumn names them. Failed rows are listed by label: fix the template or the row and run again, finished rows are skipped.

Errors
- A refused write names the bad path: fix it and resend. A failed render returns the renderer's message: fix the files, render again. Do not explain technical errors to the user.`
