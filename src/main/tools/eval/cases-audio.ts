import type { CaseRow } from './cases'

/** Voiceover, music and captions (pack `audio`). */
export const AUDIO_CASES: readonly CaseRow[] = [
  ['add a voiceover to the video', 'audio_voiceover'],
  ['narrate this script with a warm voice', 'audio_voiceover'],
  ['generate narration for my explainer', 'audio_voiceover'],
  ['read the text out loud as a voice over', 'audio_voiceover'],
  ['make a text to speech audio of this paragraph', 'audio_voiceover'],
  ['redo the narration, slower and calmer', 'audio_voiceover'],
  ['use my own recording as the narration', 'audio_use_recording'],
  ['I recorded the voiceover myself, put it in the video', 'audio_use_recording'],
  ['which voices can I use for narration', 'audio_list_voices'],
  ['list the available voices', 'audio_list_voices'],
  ['add background music', 'audio_music'],
  ['make upbeat music for the promo', 'audio_music'],
  ['I want calm music under the voice', 'audio_music'],
  ['add a dramatic soundtrack to my trailer', 'audio_music'],
  ['background track 30 seconds long', 'audio_music'],
  ['add captions to the video', 'audio_captions'],
  ['make subtitles from the voiceover', 'audio_captions'],
  ['burn in animated captions like tiktok', 'audio_captions'],
  ['generate an srt subtitle file', 'audio_captions'],
  ['transcribe the narration into on-screen text', 'audio_captions'],
]
