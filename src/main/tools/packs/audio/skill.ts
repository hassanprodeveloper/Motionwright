/** Returned with the audio pack's first tool load (ADR 0021). */
export const AUDIO_SKILL = `# Audio: voiceover, music, captions

Voice
- Before the first voiceover, know the voice: the brand kit voice if there is one; else run audio_list_voices and ask the user with studio_ask_questions (recommend one, keep "No voiceover" as an option). Never invent a voice id.
- Voices are samples (pack-<id>) or the user's own voices (own-<id>); both speak new text through audio_voiceover. The old preset voices are gone: if a kit or an old request names one, say it is no longer available and ask for a sample or own voice.
- A recording the user made (a voice element) goes through audio_use_recording: it is played as it is and cannot say new text. Pass what it says as script when you know it.
- The user's own audio: a mentioned voice element whose id is a UUID (not pack-<id>, which is a sample voice for audio_voiceover) is the voiceover the user brought. Use it with audio_use_recording without asking which voice. If you do not know what it says and the speech-to-text module is missing, ask once what it says (studio_ask_questions) and pass the answer as script. Build the scenes to its sentence times.
- Speaking in these voices can take several minutes on older computers; say so when you queue it. The job shows the parts and the time left.
- Write for the ear: short sentences, one per line, numbers as words where they are read aloud, no symbols or URLs. Give each line a delivery and a pause; use "beat" before a key point and "long" at a scene change.

Jobs
- audio_voiceover, audio_use_recording, audio_music and audio_soundtrack queue a job and return at once. End your turn; you are resumed with the output and timings.
- Build the video to the voiceover's sentence times, not the other way round. Make music as long as the video.

Captions
- After a voiceover or recording, audio_captions adds captions.json to that audio output as a new version. Pass the destination so tall videos get shorter lines. Style captions; never retime them.
- Without the Whisper module, captions follow sentence times, not words; say so once if the user cares about exact timing.

Soundtrack from code
- audio_soundtrack renders a synth track from a JSON score: bpm, bars, beatsPerBar and tracks (kick, snare, hat as step patterns like "x...x...x...x..."; bass, lead, pad as notes in beats with a wave, ADSR and optional filter; riser hits; per-track gain, pan, echo, fromBar/toBar for sections). It is data, never code. Length 5 to 180 s; the same score gives the same file.
- Plan the arrangement first: intro (hats, pad), build (add kick, bass, a riser into the drop), drop (everything), outro. Keep the mix quiet enough: gains 0.3 to 0.8 per track, the master limiter catches peaks.
- The output has soundtrack.wav and beats.json (beat and downbeat times). Pass the output to video_write as audio and put scene cuts on beats.json times; checkBeatSync-style tolerance is 0.06 s.
- Use audio_music for a quick mood bed and audio_soundtrack when the music must hit exact beats or be shaped to the story.

Mixing
- Music sits under the voice; the video tools mix them. Do not ask for a mix level unless the user raises it.`
