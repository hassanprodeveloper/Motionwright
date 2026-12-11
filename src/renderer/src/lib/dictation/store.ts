// Adapted from Orca src/renderer/src/store/slices/dictation/dictation.ts (MIT, © 2026 Lovecast Inc.).
// Orca keeps this in its zustand store; here it is a small external store read with useSyncExternalStore.
import { useSyncExternalStore } from 'react'
import type { DictationState } from '@shared/dictation/settings'
import type { DictationTranscriptSnapshot } from '@shared/dictation/transcript'
import type { SpeechModelState } from '@shared/ipc/harness/contract-dictation'
import { invoke, onEvent } from '../ipc'

export type DictationLiveText = Pick<DictationTranscriptSnapshot, 'committed' | 'tentative'> & {
  /** The engine heard speech it hasn't committed yet (pause-cut on-device models only). */
  speechPending: boolean
}

export const NO_DICTATION_LIVE_TEXT: DictationLiveText = {
  committed: '',
  tentative: '',
  speechPending: false,
}

type Snapshot = {
  dictationState: DictationState
  /** The current session's words so far; committed ones have already been inserted. */
  liveText: DictationLiveText
  modelStates: SpeechModelState[]
}

let snapshot: Snapshot = {
  dictationState: 'idle',
  liveText: NO_DICTATION_LIVE_TEXT,
  modelStates: [],
}
const listeners = new Set<() => void>()

function set(patch: Partial<Snapshot>): void {
  snapshot = { ...snapshot, ...patch }
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const getDictationSnapshot = (): Snapshot => snapshot
export const setDictationState = (dictationState: DictationState): void => set({ dictationState })
export const setLiveText = (liveText: DictationLiveText): void => set({ liveText })

function sameModelState(a: SpeechModelState, b: SpeechModelState): boolean {
  return a.id === b.id && a.status === b.status && a.progress === b.progress && a.error === b.error
}

/** Keeps the array identity when nothing changed, so subscribers don't rerender on every refresh. */
export function setModelStates(states: SpeechModelState[]): void {
  const previous = snapshot.modelStates
  const same =
    previous.length === states.length &&
    previous.every((state, index) => {
      const next = states[index]
      return next !== undefined && sameModelState(state, next)
    })
  if (!same) set({ modelStates: states })
}

export async function refreshModelStates(): Promise<SpeechModelState[]> {
  try {
    setModelStates(await invoke('dictation:modelStates'))
  } catch (error) {
    console.error('Failed to fetch speech model states:', error)
  }
  return snapshot.modelStates
}

/** One state arrives per progress tick on `dictation:modelState`; merge it into the list. */
export function applyModelStateEvent(state: SpeechModelState): void {
  const rest = snapshot.modelStates.filter((s) => s.id !== state.id)
  setModelStates([...rest, state])
}

/** Follows `dictation:modelState` while mounted. */
export function subscribeModelStateEvents(): () => void {
  return onEvent('dictation:modelState', applyModelStateEvent)
}

export function useDictationStore<T>(select: (s: Snapshot) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => select(snapshot),
    () => select(snapshot),
  )
}
