import { isReadable, type Skill, wordSkills } from '../curriculum'
import type { Word } from '../data/types'
import { WORDS } from '../data/words'
import { analyzeSpelling } from '../engine/spelling'

const TONE_MARK = /[่-๋]/

/**
 * A real word from the checked list that shows a letter at the start or end of a
 * syllable — for drill feedback ("esim. บาท bàat"). Words made only of things already
 * taught come first, then plain ones (no tone mark, no special reading rule).
 * Undefined when no listed word shows the letter there without an untaught rule.
 */
export function exampleFor(letter: string, position: 'initial' | 'final', taught: ReadonlySet<Skill> = new Set()): Word | undefined {
  const fits = WORDS.filter((w) => {
    const a = analyzeSpelling(w.thai)
    return position === 'initial' ? a.initial === letter && !a.leader : a.final === letter
  })
  // Words that need a rule not taught yet (สัตว์ before ◌์) are never shown.
  const simple = (w: Word) => wordSkills(w).every((s) => s.startsWith('letter:') || s.startsWith('vowel:'))
  const plain = (w: Word) => simple(w) && !TONE_MARK.test(w.thai)
  const readable = (w: Word) => isReadable(w.thai, taught)
  return fits.find((w) => plain(w) && readable(w)) ?? fits.find(readable) ?? fits.find(plain) ?? fits.find(simple)
}
