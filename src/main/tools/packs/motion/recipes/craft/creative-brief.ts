import type { Recipe } from '@shared/motion-recipes'

export const recipe: Recipe = {
  id: 'craft-creative-brief',
  title: 'Creative brief from a vague request',
  group: 'craft',
  useWhen:
    'The request is vague (make a cool promo video): turn it into a short brief with a few questions before building.',
  tags: ['brief', 'questions', 'scope', 'planning', 'requirements', 'client', 'clarify'],
  libs: [],
  source: {
    kind: 'iart',
    repo: 'iart-ai/freelance-motion-skills',
    skill: 'creative-brief',
    commit: 'fbee875',
  },
  body: `Adapted from iart-ai/freelance-motion-skills (MIT) creative-brief; rewritten for Motionwright.

A brief is a decision document, not a wish list. Each line must be concrete and testable. Then every later choice traces back to a line.

How far to go
- Clear request (topic, length, target, message known): write the brief, show it, proceed. Do not interrogate.
- Vague request: fill the dimensions below. Ask only about what changes the result; write a best guess for the rest and mark it as an assumption.

The dimensions
1. Message: the one thing the viewer should remember or do. One sentence.
2. Audience: who watches, where, with sound on or off.
3. Goal and call to action: what happens after (visit, buy, subscribe). Exact wording.
4. Destination: platform and target (use studio_destination_presets for size, fps, length cap). Vertical or landscape follows from it.
5. Length: within the target cap. Short is better: 15-30 s for social, 30-90 s for explainers.
6. Content: what is given (script, text, numbers, logo, photos, footage) and what must be made.
7. Look: brand kit applied or not; three mood words; references the user likes (describe, never copy).
8. Voice and sound: voiceover (which voice, language), music mood, or silent with captions.
9. Must include and must avoid: required text, legal lines, forbidden colors or claims.
10. Deadline and rounds of changes, if they matter.

Translating vague words
- cool, modern: ask for two options: (a) dark, high contrast, snappy motion, (b) light, clean, calm motion.
- energetic: fast cuts, 0.15-0.35 s moves, beat-synced music.
- professional: Corporate personality, restrained color, no bounce.
- premium: slow eases, long holds, generous space.
Offer bounded choices, never open questions.

Asking (studio_ask_questions)
- Ask at most 3-5 questions in one go, each with 2-4 concrete options and a default, so the user can answer in one click.
- Blockers (change the price of the work or the spec): message, destination, source content. Ask these.
- Cosmetic gaps: assume and flag. Example: Assumption: upbeat music, no voiceover.
- Contradictory asks (calm and hype): ask the user to rank, do not average them.

Recording (studio_update_brief)
Write the brief with: message, audience, goal and CTA, target, length, content, look, sound, must and must-not, assumptions. Keep it under 150 words. Update it when the user changes direction. Then studio_show_plan with scenes and times, and start building only after the user agrees.

Scene plan from the brief
- Divide the length into scenes of 3-6 s (1-2 s for promos), one idea each. Hook first, CTA last with a hold of 2 s or more.
- Write the on-screen words per scene now; check about 3 words per second plus 1 s of reading time.

Check
- Can you state the whole video in one sentence and does the plan show it? If not, the brief is not done.`,
}
