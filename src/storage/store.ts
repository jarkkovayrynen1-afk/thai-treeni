import { useSyncExternalStore } from 'react'
import { updateStat, type ItemStat } from '../engine/srs'

// All progress lives in one localStorage entry. Every access is wrapped in try/catch:
// private mode or blocked storage must never break the app, it just won't remember.

export type DrillId = 'class' | 'initial' | 'final' | 'sound' | 'vowelSound' | 'vowelLength' | 'liveDead' | 'toneSteps' | 'tone'
/** A drill, or a mix of one family's drills. */
export type DrillParam = DrillId | 'mix' | 'vmix'

export interface RoundRecord {
  at: number
  drill: DrillParam
  mode: 'calm' | 'fast'
  score: number
  total: number
}

export interface Settings {
  /** Seconds per question in fast mode. */
  seconds: number
  /** Show the class color even when the question asks for the class. */
  colorInClassQuestions: boolean
  /** Show class colours in "word → tone" questions. Off = like real text. */
  colorInToneQuestions: boolean
  /** Calm mode: read the letter aloud after each answer (needs a Thai voice). */
  speakAfterAnswer: boolean
}

export interface AppState {
  v: 1
  lessonsDone: string[]
  stats: Record<DrillId, Record<string, ItemStat>>
  rounds: RoundRecord[]
  settings: Settings
  /** Words the user has checked in the word list. */
  verified: string[]
  /** When the tone table was opened (ms since epoch). The aim is to need it less. */
  tableOpens: number[]
  /** Latest results per tone lesson, newest last: '1' right, '0' wrong. */
  toneLog: Record<string, string>
  /** Tone lessons practised well enough to open the next one. Never taken back. */
  tonesPassed: string[]
}

const KEY = 'thai-treeni:v1'
const MAX_ROUNDS = 200
const MAX_TABLE_OPENS = 1000
/** Coming back within this time is the same look at the table, not a new one. */
const SAME_LOOK_MS = 5000

export const initialState = (): AppState => ({
  v: 1,
  lessonsDone: [],
  stats: { class: {}, initial: {}, final: {}, sound: {}, vowelSound: {}, vowelLength: {}, liveDead: {}, toneSteps: {}, tone: {} },
  rounds: [],
  settings: { seconds: 5, colorInClassQuestions: false, colorInToneQuestions: true, speakAfterAnswer: true },
  verified: [],
  tableOpens: [],
  toneLog: {},
  tonesPassed: [],
})

/** Merge stored data over defaults so older saves gain new fields. */
export function hydrate(raw: unknown): AppState {
  const base = initialState()
  if (!raw || typeof raw !== 'object' || (raw as { v?: unknown }).v !== 1) return base
  const r = raw as Partial<AppState>
  return {
    ...base,
    ...r,
    stats: { ...base.stats, ...r.stats },
    settings: { ...base.settings, ...r.settings },
  }
}

function load(): AppState {
  try {
    const text = localStorage.getItem(KEY)
    return text ? hydrate(JSON.parse(text)) : initialState()
  } catch {
    return initialState()
  }
}

let state: AppState = load()
const listeners = new Set<() => void>()

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // Storage full or blocked: keep working from memory.
  }
}

export function getState(): AppState {
  return state
}

export function setState(update: (s: AppState) => AppState) {
  state = update(state)
  save()
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useAppState<T>(select: (s: AppState) => T): T {
  return useSyncExternalStore(subscribe, () => select(state))
}

// ── Actions

export function markLessonDone(id: string) {
  setState((s) => (s.lessonsDone.includes(id) ? s : { ...s, lessonsDone: [...s.lessonsDone, id] }))
}

export function recordAnswer(drill: DrillId, item: string, correct: boolean) {
  const now = Date.now()
  setState((s) => ({
    ...s,
    stats: { ...s.stats, [drill]: { ...s.stats[drill], [item]: updateStat(s.stats[drill][item], correct, now) } },
  }))
}

export function recordRound(round: RoundRecord) {
  setState((s) => ({ ...s, rounds: [...s.rounds, round].slice(-MAX_ROUNDS) }))
}

export function recordTableOpen() {
  const now = Date.now()
  setState((s) => (now - (s.tableOpens.at(-1) ?? 0) < SAME_LOOK_MS ? s : { ...s, tableOpens: [...s.tableOpens, now].slice(-MAX_TABLE_OPENS) }))
}

export function toggleVerified(thai: string) {
  setState((s) => ({ ...s, verified: s.verified.includes(thai) ? s.verified.filter((t) => t !== thai) : [...s.verified, thai] }))
}

export function updateSettings(patch: Partial<Settings>) {
  setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }))
}

export function resetProgress() {
  setState((s) => ({ ...initialState(), settings: s.settings }))
}

export function exportJson(): string {
  return JSON.stringify(state, null, 1)
}

export function importJson(text: string): boolean {
  try {
    const parsed = JSON.parse(text)
    if (parsed?.v !== 1) return false
    setState(() => hydrate(parsed))
    return true
  } catch {
    return false
  }
}
