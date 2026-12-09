import type { Word } from '../data/types'
import { WORDS } from '../data/words'
import { analyzeSpelling } from '../engine/spelling'

const TONE_MARK = /[่-๋]/

/**
 * A real word from the checked list that shows a letter at the start or end of a
 * syllable — for drill feedback ("esim. บาท bàat"). Plain words first: no tone mark,
 * no silent ห in front. Undefined for letters no listed word uses there.
 */
export function exampleFor(letter: string, position: 'initial' | 'final'): Word | undefined {
  const fits = WORDS.filter((w) => {
    const a = analyzeSpelling(w.thai)
    return position === 'initial' ? a.initial === letter && !a.leader : a.final === letter
  })
  return fits.find((w) => !TONE_MARK.test(w.thai)) ?? fits[0]
}
