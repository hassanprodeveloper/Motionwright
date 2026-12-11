/** Returned with the audio pack's first tool load (ADR 0021). */
export const AUDIO_SKILL = `# Audio: voiceover, music, captions

Voice
- Before the first voiceover, know the voice: the brand kit voice if there is one; else run audio_list_voices and ask the user with studio_ask_questions (recommend one, keep "No voiceover" as an option). Never invent a voice id.
- Voices are samples (pack-<id>) or the user's own voices (own-<id>); both speak new text through audio_voiceover. The old preset voices are gone: if a kit or an old request names one, say it is no longer available and ask for a sample or own voice.
- A recording the user made (a voice element) goes through audio_use_recording: it is played as it is and cannot say new text. Pass what it says as script when you know it.
- Speaking in these voices can take several minutes on older computers; say so when you queue it. The job shows the parts and the time left.
- Write for the ear: short sentences, one per line, numbers as words where they are read aloud, no symbols or URLs. Give each line a delivery and a pause; use "beat" before a key point and "long" at a scene change.

Jobs
- audio_voiceover, audio_use_recording and audio_music queue a job and return at once. End your turn; you are resumed with the output and timings.
- Build the video to the voiceover's sentence times, not the other way round. Make music as long as the video.

Captions
- After a voiceover or recording, audio_captions adds captions.json to that audio output as a new version. Pass the destination so tall videos get shorter lines. Style captions; never retime them.
- Without the Whisper module, captions follow sentence times, not words; say so once if the user cares about exact timing.

Mixing
- Music sits under the voice; the video tools mix them. Do not ask for a mix level unless the user raises it.`
