import { isReadable, taughtSkills, toneStageOf, wordsForLesson } from './curriculum'
import { LESSON_BY_ID, LESSONS, LIVE_DEAD_LESSON, SYLLABLE_LESSONS, VOWEL_LESSON_BY_ID, VOWEL_LESSONS } from './data/lessons'
import { TONE_LESSONS } from './data/toneLessons'
import type { Word } from './data/types'
import { FORM_BY_ID } from './data/vowels'
import { WORDS } from './data/words'
import { setState, type AppState, type DrillId, type DrillParam } from './storage/store'

export type Family = 'consonant' | 'vowel' | 'syllable' | 'tone'

export const CONSONANT_DRILLS: DrillId[] = ['class', 'initial', 'final', 'sound']
export const VOWEL_DRILLS: DrillId[] = ['vowelSound', 'vowelLength']
export const TONE_DRILLS: DrillId[] = ['toneSteps', 'tone']
export const FAMILY_DRILLS: Record<Family, DrillId[]> = { consonant: CONSONANT_DRILLS, vowel: VOWEL_DRILLS, syllable: ['liveDead'], tone: TONE_DRILLS }

export const familyOf = (d: DrillParam): Family =>
  d === 'mix' ? 'consonant' : d === 'vmix' ? 'vowel' : (Object.keys(FAMILY_DRILLS) as Family[]).find((f) => FAMILY_DRILLS[f].includes(d))!

export const drillsOf = (d: DrillParam): DrillId[] => (d === 'mix' ? CONSONANT_DRILLS : d === 'vmix' ? VOWEL_DRILLS : [d])

/** The drill to start with after a lesson: a mix of the family's drills, or its gentlest one. */
export const FAMILY_MIX: Record<Family, DrillParam> = { consonant: 'mix', vowel: 'vmix', syllable: 'liveDead', tone: 'toneSteps' }
/** The drill for a fast round. */
export const FAMILY_FAST: Record<Family, DrillParam> = { ...FAMILY_MIX, tone: 'tone' }

/** Every lesson in teaching order, whatever its kind. */
export interface AnyLesson {
  id: string
  title: string
  family: Family
  optional?: boolean
  /** Letters, vowel form ids, or nothing for the rule lesson. */
  items: string[]
}

export const ALL_LESSONS: AnyLesson[] = [
  ...LESSONS.map((l) => ({ id: l.id, title: l.title, family: 'consonant' as const, optional: l.optional, items: l.letters })),
  ...VOWEL_LESSONS.map((l) => ({ id: l.id, title: l.title, family: 'vowel' as const, optional: l.optional, items: l.forms })),
  ...SYLLABLE_LESSONS.map((l) => ({ id: l.id, title: l.title, family: 'syllable' as const, items: [] })),
  ...TONE_LESSONS.map((l) => ({ id: l.id, title: l.title, family: 'tone' as const, items: [] })),
]

/** Letters from every lesson the user has gone through, in lesson order. */
export function learnedLetters(lessonsDone: readonly string[]): string[] {
  return LESSONS.filter((l) => lessonsDone.includes(l.id)).flatMap((l) => l.letters)
}

const drillableForms = (ids: readonly string[]) => ids.filter((id) => FORM_BY_ID.get(id)?.drillable)

/** Vowel forms from finished vowel lessons (the invisible o is taught, not drilled). */
export function learnedForms(lessonsDone: readonly string[]): string[] {
  return drillableForms(VOWEL_LESSONS.filter((l) => lessonsDone.includes(l.id)).flatMap((l) => l.forms))
}

/** The live/dead drill opens once there are this many words of each kind to ask about. */
const MIN_WORDS_PER_KIND = 4

const enoughToDrill = (words: readonly string[]): boolean =>
  (['live', 'dead'] as const).every((kind) => WORDS.filter((w) => w.live === kind && words.includes(w.thai)).length >= MIN_WORDS_PER_KIND)

/**
 * Words for the live/dead drill: only words in which every letter, vowel shape and
 * reading rule has been taught. Empty until there are enough of them — the drill stays
 * closed rather than asking about something the learner has not met.
 */
export function wordPool(lessonsDone: readonly string[]): string[] {
  const taught = taughtSkills(lessonsDone)
  if (!taught.has('live-dead')) return []
  const readable = WORDS.filter((w) => isReadable(w.thai, taught)).map((w) => w.thai)
  return enoughToDrill(readable) ? readable : []
}

/** The tone drills open once at least two tones have this many words each. */
const MIN_WORDS_PER_TONE = 3

const enoughTones = (words: readonly Word[]): boolean => {
  const counts = new Map<string, number>()
  for (const w of words) counts.set(w.tone, (counts.get(w.tone) ?? 0) + 1)
  return [...counts.values()].filter((n) => n >= MIN_WORDS_PER_TONE).length >= 2
}

/** Words for the tone drills: readable, and their tone comes from a rule already taught. */
export function tonePool(lessonsDone: readonly string[]): string[] {
  const taught = taughtSkills(lessonsDone)
  if (!taught.has('live-dead')) return []
  const words = WORDS.filter((w) => taught.has(`tone:${toneStageOf(w)}`) && isReadable(w.thai, taught))
  return enoughTones(words) ? words.map((w) => w.thai) : []
}

/** What to study when the syllable or tone drills are still closed. */
export function nextReadingLesson(lessonsDone: readonly string[], family: Family = 'syllable'): AnyLesson | undefined {
  if (family === 'tone' && !lessonsDone.includes(LIVE_DEAD_LESSON.id)) return ALL_LESSONS.find((l) => l.id === LIVE_DEAD_LESSON.id)
  return ALL_LESSONS.find((l) => (l.family === 'consonant' || l.family === 'vowel') && !l.optional && !lessonsDone.includes(l.id))
}

// ── Tone lessons open one at a time: the next one once the latest answers are mostly right.

export const TONE_PASS = { answers: 20, right: 16 }

/** How the latest answers on one tone lesson's words have gone. */
export function toneProgress(log: AppState['toneLog'], lessonId: string) {
  const latest = log[lessonId] ?? ''
  return { n: latest.length, ok: [...latest].filter((x) => x === '1').length }
}

/** Records an answer about a word's tone and opens the next tone lesson when it is time. */
export function recordToneAnswer(word: Word, correct: boolean) {
  const stage = toneStageOf(word)
  setState((s) => {
    const toneLog = { ...s.toneLog, [stage]: ((s.toneLog[stage] ?? '') + (correct ? '1' : '0')).slice(-TONE_PASS.answers) }
    const passed = toneProgress(toneLog, stage).ok >= TONE_PASS.right
    return { ...s, toneLog, tonesPassed: passed && !s.tonesPassed.includes(stage) ? [...s.tonesPassed, stage] : s.tonesPassed }
  })
}

/** The lesson that has to go well before this one opens; undefined when it is open. */
export function lockedBy(lesson: AnyLesson, { lessonsDone, tonesPassed }: Pick<AppState, 'lessonsDone' | 'tonesPassed'>): AnyLesson | undefined {
  if (lesson.family !== 'tone' || lessonsDone.includes(lesson.id)) return undefined
  const before = ALL_LESSONS[ALL_LESSONS.indexOf(lesson) - 1]
  if (before.family === 'tone') return tonesPassed.includes(before.id) ? undefined : before
  return lessonsDone.includes(LIVE_DEAD_LESSON.id) ? undefined : ALL_LESSONS.find((l) => l.id === LIVE_DEAD_LESSON.id)
}

/** Everything taught so far in a family: where drills take their answer options from. */
export const learnedItems = (lessonsDone: readonly string[], family: Family): string[] =>
  family === 'consonant' ? learnedLetters(lessonsDone) : family === 'vowel' ? learnedForms(lessonsDone) : family === 'tone' ? tonePool(lessonsDone) : wordPool(lessonsDone)

/** Combined attempts / correct for some items across the chosen drills. */
export function itemsScore(stats: AppState['stats'], items: readonly string[], drills: readonly DrillId[]) {
  let n = 0
  let ok = 0
  for (const d of drills) {
    for (const item of items) {
      const s = stats[d][item]
      if (s) {
        n += s.n
        ok += s.ok
      }
    }
  }
  return { n, ok }
}

/** Letters across the consonant drills (or the ones given). */
export const lettersScore = (stats: AppState['stats'], letters: readonly string[], drills: readonly DrillId[] = CONSONANT_DRILLS) =>
  itemsScore(stats, letters, drills)

export const TARGET_ACCURACY = 0.8
export const MIN_ATTEMPTS_PER_ITEM = 3
const MIN_LIVE_DEAD_ATTEMPTS = 30

export function nextLesson(lessonsDone: readonly string[]): AnyLesson | undefined {
  return ALL_LESSONS.find((l) => !l.optional && !lessonsDone.includes(l.id))
}

/** Every listed word whose tone rule this tone lesson teaches. */
export const toneWordsOf = (lessonId: string): string[] => WORDS.filter((w) => toneStageOf(w) === lessonId).map((w) => w.thai)

export function lessonScore(stats: AppState['stats'], lesson: AnyLesson) {
  if (lesson.family === 'syllable') return itemsScore(stats, Object.keys(stats.liveDead), ['liveDead'])
  if (lesson.family === 'tone') return itemsScore(stats, toneWordsOf(lesson.id), TONE_DRILLS)
  return itemsScore(stats, lesson.family === 'vowel' ? drillableForms(lesson.items) : lesson.items, FAMILY_DRILLS[lesson.family])
}

/** "Mastered" = enough attempts at ≥80 % accuracy; for tones, the next lesson has opened. */
export function lessonMastered({ stats, tonesPassed }: Pick<AppState, 'stats' | 'tonesPassed'>, lesson: AnyLesson): boolean {
  if (lesson.family === 'tone') return tonesPassed.includes(lesson.id)
  const s = lessonScore(stats, lesson)
  const needed = lesson.family === 'syllable' ? MIN_LIVE_DEAD_ATTEMPTS : lesson.items.length * MIN_ATTEMPTS_PER_ITEM
  return s.n >= needed && s.ok / s.n >= TARGET_ACCURACY
}

/**
 * Resolves a drill pool spec for a family: "done", "lesson:<id>", or an explicit list
 * ("letters:ก,ข", "forms:a,aa", "words:ตา,มา").
 */
export function resolvePool(spec: string | null, lessonsDone: readonly string[], family: Family): string[] {
  const list = spec?.match(/^(letters|forms|words):(.*)$/)
  if (list) return list[2].split(',').filter(Boolean)
  if (spec?.startsWith('lesson:')) {
    const id = spec.slice(7)
    if (family === 'consonant') return LESSON_BY_ID.get(id)?.letters ?? []
    if (family === 'vowel') return drillableForms(VOWEL_LESSON_BY_ID.get(id)?.forms ?? [])
    if (family === 'tone') {
      const open = new Set(tonePool(lessonsDone))
      const taught = WORDS.filter((w) => open.has(w.thai))
      const own = taught.filter((w) => toneStageOf(w) === id)
      return (enoughTones(own) ? own : taught).map((w) => w.thai)
    }
    const readable = wordPool(lessonsDone)
    const practised = wordsForLesson(id).filter((w) => readable.includes(w))
    return enoughToDrill(practised) ? practised : readable
  }
  if (family === 'vowel') return learnedForms(lessonsDone)
  if (family === 'syllable') return wordPool(lessonsDone)
  if (family === 'tone') return tonePool(lessonsDone)
  return learnedLetters(lessonsDone)
}

/** How a family's missed items are passed back as a pool. */
export const POOL_PREFIX: Record<Family, string> = { consonant: 'letters', vowel: 'forms', syllable: 'words', tone: 'words' }
