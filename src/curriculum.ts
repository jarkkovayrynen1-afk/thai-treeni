import { CONSONANT_BY_CHAR } from './data/consonants'
import { LESSONS, SYLLABLE_LESSONS, VOWEL_LESSONS } from './data/lessons'
import { STAGE_OF_BRANCH, TONE_LESSONS, type ToneStage } from './data/toneLessons'
import type { Word } from './data/types'
import { vowelForm } from './data/vowels'
import { WORDS } from './data/words'
import { analyzeSpelling } from './engine/spelling'
import { toneBranch } from './engine/tone'

// What each lesson teaches and what each word needs. Drills may only ask about things
// from lessons the learner has gone through; tests/curriculum.test.ts proves it for
// every drill at every stage, so new words or lessons cannot quietly break the rule.

/**
 * Things a learner must have met before a word is fair to ask about. Letters and vowel
 * shapes come from their lessons; the rest are reading rules:
 * - ho-nam / o-nam: silent leading ห (หมา) / อ (อยู่)
 * - cluster: two consonants at the start (ปลา)
 * - silent-r: ทร read as one sound s (ทราย), สร with a silent ร (สร้าง)
 * - karan: a letter silenced by ◌์ (สัตว์)
 * - live-dead: the rule itself, including that tone marks do not matter
 * - odd-length: spoken shorter or longer than written (ต้อง, ได้) — taught nowhere yet
 * - tone:t-1 …: the tone rules of one tone lesson (not needed for reading a word)
 */
export type Skill =
  | `letter:${string}`
  | `vowel:${string}`
  | 'ho-nam'
  | 'o-nam'
  | 'cluster'
  | 'silent-r'
  | 'karan'
  | 'live-dead'
  | 'odd-length'
  | `tone:${ToneStage}`

const RULES_TAUGHT: Record<string, Skill[]> = {
  'lows-1': ['ho-nam'],
  'ld-1': ['live-dead'],
  'ld-2': ['cluster', 'silent-r', 'karan', 'o-nam'],
  ...Object.fromEntries(TONE_LESSONS.map((l) => [l.id, [`tone:${l.id}` as Skill]])),
}

export function taughtSkills(lessonsDone: readonly string[]): Set<Skill> {
  const done = new Set(lessonsDone)
  return new Set<Skill>([
    ...LESSONS.filter((l) => done.has(l.id)).flatMap((l) => l.letters.map((c): Skill => `letter:${c}`)),
    ...VOWEL_LESSONS.filter((l) => done.has(l.id)).flatMap((l) => l.forms.map((f): Skill => `vowel:${f}`)),
    ...[...LESSONS, ...SYLLABLE_LESSONS, ...TONE_LESSONS].filter((l) => done.has(l.id)).flatMap((l) => RULES_TAUGHT[l.id] ?? []),
  ])
}

/** Written vowel shape → vowel form id, keyed by "before|after|has final". */
const FORM_BY_SHAPE: Record<string, string> = {
  '|ะ|': 'a', '|ั|f': 'a+', '|า|': 'aa', '|า|f': 'aa', '|ิ|f': 'i', '|ี|': 'ii', '|ี|f': 'ii',
  '|ึ|f': 'ʉ', '|ือ|': 'ʉʉ', '|ื|f': 'ʉʉ+', '|ุ|f': 'u', '|ู|': 'uu', '|ู|f': 'uu',
  '||f': 'o+', '|อ|': 'ɔɔ', '|อ|f': 'ɔɔ+', '|ัว|': 'uua', '|ว|f': 'uua+', '|ำ|': 'am',
  'เ||': 'ee', 'เ||f': 'ee', 'เ|็|f': 'e+', 'เ|า|': 'ao', 'เ|าะ|': 'ɔ', 'เ|อ|': 'əə', 'เ|ิ|f': 'əə+',
  'เ|ีย|': 'iia', 'เ|ีย|f': 'iia', 'เ|ือ|': 'ʉʉa', 'เ|ือ|f': 'ʉʉa',
  'แ||': 'ɛɛ', 'แ||f': 'ɛɛ', 'แ|ะ|': 'ɛ', 'แ|็|f': 'ɛ+', 'เ|ะ|': 'e', 'เ|อะ|': 'ə', 'โ||': 'oo', 'โ||f': 'oo', 'โ|ะ|': 'o',
  'ใ||': 'ai-muan', 'ไ||': 'ai-malai',
}

/** The vowel shape a word is written with, as taught in the vowel lessons. */
export function vowelFormOf(thai: string): string {
  const a = analyzeSpelling(thai)
  // เ◌ย (เลย) is the shape เ◌อ takes before ย; it is taught on the เ◌อ card.
  const form = a.pre === 'เ' && a.body === '' && a.final === 'ย' ? 'əə' : FORM_BY_SHAPE[`${a.pre}|${a.body}|${a.final ? 'f' : ''}`]
  if (!form) throw new Error(`${thai}: no vowel form for ${a.pre}…${a.body}`)
  return form
}

export function wordSkills(word: Word): Skill[] {
  const a = analyzeSpelling(word.thai)
  const form = vowelFormOf(word.thai)
  const skills: Skill[] = [
    ...[...word.thai].filter((ch) => CONSONANT_BY_CHAR.has(ch) && !isVowelPart(form, ch, word.thai)).map((c): Skill => `letter:${c}`),
    `vowel:${form}`,
  ]
  if (a.leader) skills.push(a.leader === 'ห' ? 'ho-nam' : 'o-nam')
  if (a.cluster) skills.push(a.cluster === 'ร' && 'ทสศจ'.includes(a.initial) ? 'silent-r' : 'cluster')
  if (word.thai.includes('์')) skills.push('karan')
  if (vowelForm(form).vowel.len !== word.len) skills.push('odd-length')
  return [...new Set(skills)]
}

/** อ ว ย inside a vowel (มือ, ตัว, เมีย) come with the vowel lesson, not as letters. */
function isVowelPart(form: string, ch: string, thai: string): boolean {
  if (!'อวย'.includes(ch) || !vowelForm(form).text.includes(ch)) return false
  return [...thai].filter((c) => c === ch).length === 1
}

const SKILLS_BY_WORD = new Map(WORDS.map((w) => [w.thai, wordSkills(w)]))

/** Is everything in this word something the learner has already been taught? */
export const isReadable = (thai: string, taught: ReadonlySet<Skill>): boolean => SKILLS_BY_WORD.get(thai)!.every((s) => taught.has(s))

/** The tone lesson that teaches the rule this word's tone comes from. */
export const toneStageOf = (word: Word): ToneStage => STAGE_OF_BRANCH[toneBranch(word)]

/** Words that use a reading rule this lesson teaches (for "practise these"). */
export function wordsForLesson(lessonId: string): string[] {
  const rules = RULES_TAUGHT[lessonId] ?? []
  return WORDS.filter((w) => SKILLS_BY_WORD.get(w.thai)!.some((s) => rules.includes(s))).map((w) => w.thai)
}
