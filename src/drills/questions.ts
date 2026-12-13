import { CLASS_ORDER, consonant, FINAL_SOUNDS } from '../data/consonants'
import type { ConsonantClass, FinalSound, Liveness, VowelLength } from '../data/types'
import { VOWELS, vowelForm } from '../data/vowels'
import { WORDS } from '../data/words'
import { pickWeighted, shuffle, weight, type ItemStat, type Rng } from '../engine/srs'
import type { DrillId } from '../storage/store'

export type Question =
  | { kind: 'class'; letter: string; options: ConsonantClass[] }
  | { kind: 'initial'; letter: string; options: string[] }
  | { kind: 'final'; letter: string; options: FinalSound[] }
  | { kind: 'sound'; sound: string; options: string[]; correct: string[] }
  | { kind: 'vowelSound'; form: string; options: string[] }
  | { kind: 'vowelLength'; form: string }
  | { kind: 'liveDead'; word: string }

export type Answer = ConsonantClass | FinalSound | VowelLength | Liveness | string | string[]

export type Stats = Record<DrillId, Record<string, ItemStat>>

/** Sounds a beginner mixes up, used first as distractors. */
const CONFUSABLE: Record<string, string[]> = {
  g: ['k', 'dt', 'bp'], k: ['g', 'h', 't'], dt: ['t', 'd', 'g'], t: ['dt', 'd', 'k'],
  bp: ['p', 'b', 'g'], p: ['bp', 'b', 'f'], b: ['bp', 'p', 'd'], d: ['dt', 't', 'b'],
  j: ['ch', 'y', 'dt'], ch: ['j', 's', 'k'], s: ['ch', 't', 'h'], y: ['j', 'ng', 'w'],
  f: ['p', 'w', 'h'], h: ['k', '', 's'], '': ['h', 'ng', 'y'], ng: ['n', 'g', 'y'],
  n: ['m', 'ng', 'l'], m: ['n', 'b', 'w'], r: ['l', 'n', 'd'], l: ['r', 'n', 'y'], w: ['b', 'f', 'y'],
}
/**
 * Sounds a letter really has in some words, so offering them as WRONG options would
 * reject a right answer: ห is silent in ห นำ (หมา), ฑ is d in บัณฑิต, ร is l in
 * everyday speech. They are never used as distractors for these letters.
 */
export const ALSO_RIGHT: Record<string, string[]> = { ห: [''], ฑ: ['d'], ร: ['l'] }
const alsoRight = (letter: string, sound: string) => ALSO_RIGHT[letter]?.includes(sound) ?? false

const WORD_BY_THAI = new Map(WORDS.map((w) => [w.thai, w]))

export const wordOf = (thai: string) => {
  const w = WORD_BY_THAI.get(thai)
  if (!w) throw new Error(`Unknown word: ${thai}`)
  return w
}

const initialsOf = (letters: readonly string[]) => uniq(letters.map((l) => consonant(l).initial))
const finalsOf = (letters: readonly string[]) => FINAL_SOUNDS.filter((f) => letters.some((l) => consonant(l).final === f))
const classesOf = (letters: readonly string[]) => CLASS_ORDER.filter((c) => letters.some((l) => consonant(l).cls === c))

/**
 * Can this drill ask a fair question? Every answer option comes from what has been taught
 * (`known`), so a drill needs at least two taught answers to choose between — otherwise
 * it stays closed rather than offering sounds or classes the learner has not met.
 */
export function drillApplies(drill: DrillId, pool: readonly string[], known: readonly string[] = pool): boolean {
  if (!pool.length) return false
  const all = uniq([...pool, ...known])
  switch (drill) {
    case 'class':
      return classesOf(all).length >= 2
    case 'initial':
    case 'sound':
      return initialsOf(all).length >= 2
    case 'final':
      return finalsOf(pool).length >= 1 && finalsOf(all).length >= 2
    default:
      return true
  }
}

export interface QuestionContext {
  /** Letters, vowel form ids or words, depending on the drill's family. */
  pool: readonly string[]
  /** Everything taught so far in this family (defaults to the pool): answer options come from here. */
  known?: readonly string[]
  stats: Stats
  /** Items shown in the last couple of questions, to avoid instant repeats. */
  recent: readonly string[]
  rng: Rng
}

export function makeQuestion(drill: DrillId, ctx: QuestionContext): Question {
  const { pool, stats, recent, rng } = ctx
  const known = uniq([...pool, ...(ctx.known ?? [])])
  const w = (item: string) => weight(stats[drill][item])
  const pick = (items: readonly string[]) => pickWeighted(items, w, recent, rng)

  switch (drill) {
    case 'class': {
      // One lesson holds one class, so asking only its letters would always have the same
      // answer. Then mix in letters of the other classes learned so far.
      const letters = classesOf(pool).length >= 2 ? pool : known
      const letter = pickWeighted(letters, (l) => w(l) * (pool.includes(l) ? 2 : 1), recent, rng)
      return { kind: 'class', letter, options: classesOf(known) }
    }

    case 'initial': {
      const letter = pick(pool)
      const right = consonant(letter).initial
      const taught = initialsOf(known)
      const distractors = uniq([...shuffle(CONFUSABLE[right] ?? [], rng), ...shuffle(taught, rng)])
        .filter((s) => taught.includes(s) && s !== right && !alsoRight(letter, s))
        .slice(0, 3)
      return { kind: 'initial', letter, options: shuffle([right, ...distractors], rng) }
    }

    case 'final':
      return { kind: 'final', letter: pick(pool.filter((l) => consonant(l).final !== null)), options: finalsOf(known) }

    case 'sound': {
      const lettersOf = (s: string) => known.filter((l) => consonant(l).initial === s)
      // A sound is as urgent as its weakest letter.
      const sound = pickWeighted(initialsOf(pool), (s) => Math.max(...lettersOf(s).map(w)), recent, rng)
      const correct = lettersOf(sound)
      // Letters being practised first, then others learned earlier.
      const wrong = known.filter((l) => !correct.includes(l) && !alsoRight(l, sound))
      const others = [...shuffle(wrong.filter((l) => pool.includes(l)), rng), ...shuffle(wrong.filter((l) => !pool.includes(l)), rng)]
      const options = shuffle([...correct, ...others.slice(0, Math.max(3, 8 - correct.length))].slice(0, 8), rng)
      return { kind: 'sound', sound, options, correct }
    }

    case 'vowelSound': {
      const form = pick(pool)
      const v = vowelForm(form).vowel
      const soundsOf = (forms: readonly string[]) => uniq(forms.map((f) => vowelForm(f).vowel.rom))
      const taught = soundsOf(known)
      // The length partner is the classic mistake, so it is always an option once taught.
      const partner = v.pair ? [VOWELS.find((x) => x.id === v.pair)!.rom] : []
      const distractors = uniq([...partner, ...shuffle(soundsOf(pool), rng), ...shuffle(taught, rng)])
        .filter((s) => taught.includes(s) && s !== v.rom)
        .slice(0, 3)
      return { kind: 'vowelSound', form, options: shuffle([v.rom, ...distractors], rng) }
    }

    case 'vowelLength':
      return { kind: 'vowelLength', form: pick(pool) }

    case 'liveDead': {
      // Half live, half dead, so guessing "live" (the more common kind) does not pay.
      const want: Liveness = rng() < 0.5 ? 'live' : 'dead'
      const side = pool.filter((t) => wordOf(t).live === want)
      return { kind: 'liveDead', word: pick(side.length ? side : pool) }
    }
  }
}

/** The item a question is "about", for the no-instant-repeat rule and for stats. */
export function questionItem(q: Question): string {
  switch (q.kind) {
    case 'sound':
      return q.sound
    case 'vowelSound':
    case 'vowelLength':
      return q.form
    case 'liveDead':
      return q.word
    default:
      return q.letter
  }
}

export function isCorrect(q: Question, answer: Answer): boolean {
  switch (q.kind) {
    case 'class':
      return answer === consonant(q.letter).cls
    case 'initial':
      return answer === consonant(q.letter).initial
    case 'final':
      return answer === consonant(q.letter).final
    case 'sound': {
      const picked = answer as string[]
      return picked.length === q.correct.length && q.correct.every((l) => picked.includes(l))
    }
    case 'vowelSound':
      return answer === vowelForm(q.form).vowel.rom
    case 'vowelLength':
      return answer === vowelForm(q.form).vowel.len
    case 'liveDead':
      return answer === wordOf(q.word).live
  }
}

/** Per-item results to store: sound questions touch several letters at once. */
export function itemResults(q: Question, answer: Answer | null): [item: string, correct: boolean][] {
  if (q.kind !== 'sound') return [[questionItem(q), answer !== null && isCorrect(q, answer)]]
  const picked = (answer as string[] | null) ?? []
  return [
    ...q.correct.map((l): [string, boolean] => [l, picked.includes(l)]),
    ...picked.filter((l) => !q.correct.includes(l)).map((l): [string, boolean] => [l, false]),
  ]
}

const uniq = <T,>(xs: T[]): T[] => [...new Set(xs)]
